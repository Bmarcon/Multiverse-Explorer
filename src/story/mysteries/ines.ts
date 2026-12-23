// The Wrong Number.
import { G } from '../../game/game.ts';
import { propHooks } from '../../game/interact.ts';
import * as S from '../../game/state.ts';
import type { GameMap } from '../../world/map.ts';
import { as, hero, heardLive, key, log, message, onCall, pick, scene, tell } from '../lib.ts';
import { by2, find, finish, knows, lay, rec, site, type Mystery, type Rec } from './lib.ts';

const ID = 'ines';
/** The one number in the game that is written on a door in pieces. */
export const HOUSE = 6107;
const ines = as('Ines', 'ines', 1.65);
const CALLS = ['ines1', 'ines2', 'ines3'];
onCall.push((id) => {
  const r = rec(ID), i = CALLS.indexOf(id); if (i < 0) return;
  if (r && !r.done) find(r, ['one', 'two', 'three'][i]!, i + 1);
});
/** The next one rings a day after you have listened to the last. */
function next(r: Rec): void { if (r.at >= 1 && r.at < 3 && !r.done && S.day(G.save) > r.day) message(CALLS[r.at]!); }
let ring = 0, sounded = 0;
const ringing = (r: Rec | undefined): boolean => !!r && r.at === 4 && !r.done && G.kind === 'garage';

async function pickUp(r: Rec): Promise<void> {
  await scene(async () => {
    const q = G.map.byTag.get('machine'); if (q) q.light = undefined; ring = 0;
    await tell('You’ve got your hand on it before the greeting starts. You pick up.');
    await hero('Hello?'); await tell('There’s a gasp, and then a clatter, and then somebody picks the phone up off a floor.');
    await ines('You ANSWERED!'); await ines('It never gets answered! It’s always the dog!', 47);
    await pick([{ t: '“Hello, Ines.”', tag: 'heart', run: () => ines('That’s me! How did you know it was me?') }, { t: '“Is it the radio?”', tag: 'talk', run: () => ines('No! It’s not the radio! That’s why I’m ringing!') }]);
    await ines('It came on. By itself, this morning. I didn’t even hit it. And it’s got writing on the back, and it’s your number, and it says it’s been mended.');
    if (r.d.line === 1) await ines('It says “Keep it off the windowsill.” I had it on the windowsill! How did you know?'); if (r.d.line === 2) await ines('It says “Ring any time.” So I did. I rang all the times.', 44); if (r.d.line === 3) await ines('It says “Sorry I took so long.” You didn’t, though. I only rang on Sunday.');
    await hero('How long have you had that radio?'); await ines('It was here when we came. It’s older than me. Gran says it’s older than the paint.');
    await tell('Behind her there’s music, and somebody singing along who only knows the ends of the lines.'); await ines('That’s her programme. That’s Gran. She’s been so grumpy.', 44);
    await ines('Are you the radio man?');
    await pick([{ t: '“Yes. I am.”', tag: 'heart' }, { t: '“I am now.”', tag: 'talk' }, { t: '“I’m just somebody who picked up.”', tag: 'heart' }]);
    await ines('The lady said you weren’t a number yet. I said, well, he’ll have to be one some time.'); await ines('I’ve got to go. It’s the good bit. Bye! Say bye to the dog!');
    await tell('She doesn’t hang up. She just puts it down next to the radio. You listen to the good bit.');
    await tell('There’s a second one of those radios at the bottom of your parts crate. You’ve walked past it for years. It works. It’s on the same station.');
    G.save.story.setradio = 1; heardLive('ines4'); find(r, 'up'); finish(r, 'up'); G.save.helped++; G.fame(8); G.persist(); log('I picked up. It was for me.'); if (G.kind === 'garage') { ines2home(G.map); G.sfx('level'); }
  });
}
propHooks.unshift(async (p) => {
  if (G.kind !== 'garage') return false; const r = rec(ID);
  if (p.tag === 'machine' && ringing(r)) { await pickUp(r!); return true; }
  if (p.tag === 'setradio') { await listen(); return true; }
  return false;
});
const AIR = [
  ['A dance band, a long way off. Somebody’s gran comes in on the end of every line.', 'It fades out for a second, and there’s a small voice, quite close. “It’s FINE, Gran, it does that.”'],
  ['The shipping forecast, for seas you’ve never heard of. They’re all calm.', 'The man reading it sounds pleased about that.'],
  ['Static. You wait. Under the static there’s somebody turning a page.'],
  ['A play. A door opens. Somebody says, “I didn’t think you’d come.” Then it’s the news.'],
  ['A recipe for soup. It’s Dot’s soup. She’s going to be furious.'],
];
async function listen(): Promise<void> {
  const d = S.day(G.save); G.sfx('dial'); for (const t of AIR[d % AIR.length]!) await tell(t); if (G.save.story.radioDay !== d) { G.save.story.radioDay = d; G.player.hp = G.player.maxHp; G.float(G.player.x, G.player.y - 50, 'Sat and listened', '#ffe9b8'); }
}
const ines2home = (m: GameMap): void => { if (!m.byTag.get('setradio')) { const q = m.add({ sprite: 'pr_myst_23', x: 226, y: 268, bw: 0, bh: 0, kind: 'use', tag: 'setradio', label: 'Mended radio', scale: 0.62, light: { r: 34, c: '#ffc36b', dy: -14 } }); m.byTag.set('setradio', q); } };

export const wrong: Mystery = {
  id: ID, title: 'The Wrong Number', call: 'ines1', fits: () => true,
  rumour: 'Isn’t your machine flashing? It’s none of my business. I can see it from here, that’s all.',
  notes: {
    one: 'A little girl called Ines wants her radio mended. The operator told her my number doesn’t exist yet. Her door starts with sixty-one.',
    two: 'Ines rang again. The next bit of the number’s come off her door. It’s a round one.',
    three: 'The last bit of her door is the same as she is. She’s seven. My number’s on the back of the radio.',
    house: (r) => `There’s an empty house in ${HOUSE}, with a radio in it. ${r.at >= 4 ? 'There’s something on the back of it now.' : 'There’s nothing on the back of it.'}`,
    sign: 'I mended it, and wrote my number on the back.',
    up: 'I picked up.',
  },
  nudge: (r) => (r.at >= 4 ? 'The phone’s ringing at home.' : r.at === 3 ? (knows(r, 'house') ? 'She said there was writing on the back. There isn’t any. Not yet.' : 'Sixty-one, and a round one, and Ines.') : 'She’ll ring again. I should listen to the machine when I’m home.'),
  ends: { up: 'She rang the right number.' },
  home: (m, r) => { ring = 1.5; if (r.done) { ines2home(m); return; } next(r); if (r.at === 0) message('ines1'); if (G.save.story.message || ringing(r)) { const q = m.byTag.get('machine'); if (q) q.light = { r: 26, c: '#ff5a4a', dy: -20, flicker: true }; } },
  lay: (_m, r, here) => {
    if (here !== HOUSE || r.at < 3 && !r.done) return;
    const c = site(200, 180, 0.22);
    lay('bd_bloom_1', by2(c, 0, -30), { label: 'Empty house', bw: 170, bh: 60, ...(r.done ? { light: { r: 100, c: '#ffbd66', dy: -34 } } : {}) }, async () => {
      if (r.done) { await tell('There’s a sign in the garden that says SOLD. Somebody’s chalked a hopscotch on the path, and it’s years old, and it wasn’t here last week.'); return; }
      await tell('Nobody’s ever lived in it. The paint’s still tacky. There are four numbers on the door, brand new, one screw in each. Six. One. Nought. Seven.');
    });
    lay(r.at >= 4 ? 'pr_myst_23' : 'pr_myst_8', by2(c, 62, 26), { label: r.at >= 4 ? 'Radio' : 'Broken radio', bw: 24, bh: 10 }, async () => {
      if (r.at >= 4) { await tell('It’s playing very quietly, to a house with nobody in it yet.'); return; }
      find(r, 'house'); await tell('Somebody’s left it out with the rubbish. The back’s hanging off. You turn it over.'); await tell('There’s no writing on it. There’s no number. There’s a clean, square patch, about the right size for one.');
      const cost = { battery: 1, copper: 2 };
      const c2 = await pick([{ t: 'Mend it · 1 battery, 2 copper', tag: 'heart', off: S.canPay(G.save, cost) ? undefined : 'Missing parts' }, { t: 'Leave it for now', tag: 'bye' }]); if (c2 !== 0) return;
      S.pay(G.save, cost); G.sfx('craft'); await tell('It’s a dry joint and a dead cell. It takes you ten minutes. You could have done it at seven.');
      await tell('You get your pencil out. You write your own number on the back, in your own handwriting, and look at it.');
      const w = await pick([{ t: 'Leave it at that', tag: 'talk' }, { t: '“Keep it off the windowsill.”', tag: 'talk' }, { t: '“Ring any time.”', tag: 'heart' }, { t: '“Sorry I took so long.”', tag: 'heart' }], 'Add anything?');
      r.d.line = w; find(r, 'sign', 4); r.at = 4; await hero('So that’s how she’s got it.'); await tell('You put it back where you found it, under the porch, out of the rain. Somebody’ll be along. It might be a while.'); G.persist();
      const q = G.map.props.find((p) => p.label === 'Broken radio'); if (q) { q.sprite = 'pr_myst_23'; q.label = 'Radio'; q.light = { r: 40, c: '#ffc36b', dy: -14 }; } log('Mended a radio for somebody who hasn’t moved in.');
    });
  },
  tick: (dt, r) => { if (!ringing(r)) return; ring -= dt; if (ring > 0) return; ring = 2.6; G.sfx('dial'); if (!sounded++) G.toast(`The phone’s ringing · ${key('interact')} to pick up`, 60); const q = G.map.byTag.get('machine'); if (q) { q.light = { r: 40, c: '#ff5a4a', dy: -20, flicker: true }; G.float(q.x, q.y - 40, 'Ring ring', '#ffb0a0'); } },
};

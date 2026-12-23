// The first four: a man with a folding table, something with spears in it, a drawing, and a hole in the grass.
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import { STORY } from '../../game/talk.ts';
import type { Actor } from '../../game/actor.ts';
import type { Person } from '../../world/people.ts';
import { isAuthored, profile, type Biome, type WorldProfile } from '../../world/profile.ts';
import { by, cast, hero, log, look, pick, scene, tell, wait } from '../lib.ts';
import { by2, clear, foot, lay, onWay, site, stand } from '../mysteries/lib.ts';
import { begin } from './foes.ts';
import { akin, close, false_, find, five, five_, jot, knows, live, n, number, page, paces, rec, target, town, turn, wind8, wrong, type Hunt, type Rec } from './lib.ts';

type P2 = { x: number; y: number };
const still = { still: true } as const;
const away = (w: WorldProfile): boolean => town(w) && w.people >= 5;
/** A quiet corner, not far from where you come in. */
const nook = (k = 0.45, gap = 60): P2 => onWay(k, gap);
/** Somewhere with room in it, in case it comes to that. */
const room = (k = 0.6): P2 => { const c = site(280, 200, k); return foot(c.x, c.y); };

// ---- Vacant Possession ---------------------------------------------------------------------------------------------------------
const quillP = (x = 0, y = 0): Person => cast('quill', 'Ambrose Quill', 'quill', 'barkeep', ['greedy', 'warm'], 3, { x, y }, -1, { ...still, story: 'quill', title: 'Properties', likes: ['whisky', 'tea', 'watch'], pitch: 1.04 });
const SHOES: Record<Biome, string> = {
  frost: 'There’s grit in the welts, the sort you put down for ice.', ash: 'The soles have melted a bit at the edges, and set again.', verdant: 'There’s moss on them. It’s alive. It’s got as far as the laces.', fungal: 'There’s a small mushroom in the left one. It’s settled in.',
  glass: 'The soles are full of sand that’s been somewhere so hot it’s gone clear.', drowned: 'There’s a tidemark on them, well above the ankle.', meadow: 'There’s grass seed in the laces, and most of a daisy.', crystal: 'There are splinters of crystal in the heels. They’re humming.',
  city: 'There’s brick dust in the welts, and a bus ticket stuck to one heel. It’s for a bus that hasn’t run in years.', neon: 'There’s paint on the toes. It’s pink, and it lights up when you tap it.', reef: 'There’s a barnacle on the left toe. It’s made itself at home.', autumn: 'They’re full of leaves. Red ones. He’s given up emptying them.',
  sky: 'They’ve got rope burns round the ankles. You’d tie yourself on, up there.', bloom: 'There’s pollen on them in lumps the size of peas.', bone: 'There’s white dust in the welts, and a tooth. It’s the size of a spoon.',
};
const LIE_OF: Record<WorldProfile['landform'], string> = {
  island: '“One lump of land with water all round it. Nobody walks up behind you.”', valley: '“A valley. High sides. You hear them coming.”', river: '“One river, straight through the middle, and me on the other bank.”', ring: '“A lake like a wedding ring. I’m a romantic.”', archipelago: '“Islands, dear. Lots of little ones. They’d never know which.”',
  plain: '“Somewhere flat. Dead flat. I’ve had enough of stairs.”', spiral: '“There’s water there that goes round and round and in. You could watch it all day.”', delta: '“Where the river can’t make its mind up. Fingers everywhere.”', lakes: '“More lakes than you could name, and I’ve sold most of them.”', causeway: '“Stepping stones. The whole country’s stepping stones. I pull them up after me.”',
};
export const quill: Hunt = {
  id: 'quill', title: 'Vacant Possession', who: 'Ambrose Quill', art: 36, pay: 260, by: 'Eleven people',
  poster: 'AMBROSE QUILL. Sells worlds. Hasn’t got any. Wanted by eleven people who’ve all bought the same one.',
  fits: () => true,
  plan: (r) => { five(r, 'quill', (p) => town(p)); r.d.a = number('quill', 9, away, five_(r)); r.d.w = number('quill', 10, (p) => p.state === 'village', [n(r, 'a'), ...five_(r)]); jot([n(r, 'a')], 'Quill had a table here.'); },
  town: (r) => n(r, 'a'), about: 'Ambrose Quill',
  said: (r) => [
    { k: 'land', t: ['Lovely man. He sat there and told me where he’d live, if he could have any place he’d ever sold.', LIE_OF[target(r).landform], 'His eyes went a bit misty. I nearly bought another one.'] },
    { k: 'lie', t: [`Quill? He’s gone to ${false_(r)}. He said so. ${false_(r).replace(/^./, (c) => c.toUpperCase())}. I’d swear to it.`, 'I’d swear to it twice, if anybody asked twice.'], lie: { by: 'shoes', ask: `“His shoes haven’t been anywhere near ${false_(r)}.”`, t: ['You looked at his SHOES?', `Five credits, he gave me. “Tell them ${false_(r)},” he said. I said what’s it worth, and he said five credits. I’d have done it for three.`], k: 'paid' } },
    { k: 'sold', t: [`I bought ${n(r, 'w')} off him. The whole of it. I’ve got the deed. It’s got a ribbon.`, 'Then my sister showed me hers.'] },
  ],
  none: ['I didn’t buy anything. I nearly bought a moon.', 'I only saw the back of him, and he was carrying a table.'],
  notes: {
    book: (r) => page(r), shoes: (r) => `He left his other shoes. ${SHOES[target(r).biome]}`,
    land: (r) => `Where he’d live, if he could: ${LIE_OF[target(r).landform]}`,
    lie: (r) => `Somebody swears he went to ${false_(r)}.`, paid: 'That was five credits’ worth of swearing.',
    sold: (r) => `The one he sold eleven times is ${n(r, 'w')}.`,
    him: (r) => `He’s in ${target(r).name}, ${n(r, 't')}. He says I should go and look at ${n(r, 'w')} before I do anything.`,
    soup: (r) => `Eleven people moved to ${n(r, 'w')} on the same day with the same piece of paper. There’s a rota.`,
  },
  goal: (r) => (knows(r, 'him') ? (knows(r, 'soup') ? 'Go back to Quill' : `Look at what he sold: ${n(r, 'w')}`) : knows(r, 'book') ? 'Work out which number Quill went to' : 'Look for Quill’s table, and ask who saw him'),
  at: (r) => (knows(r, 'him') ? (knows(r, 'soup') ? n(r, 't') : n(r, 'w')) : knows(r, 'book') ? undefined : n(r, 'a')),
  spot: () => G.map.byTag.get('hunt:spot'),
  lay: (r, h) => {
    if (h === n(r, 'a')) {
      const at = nook(); lay('pr_myst_24', at, { label: 'A folding table', bw: 28, bh: 10 }, async () => {
        await tell('Somebody’s left a table. There’s a sign on it, face down. “ALL SORTS OF WORLDS. SEE INSIDE. NO TYRE KICKERS.”');
        if (!knows(r, 'book')) { await tell('There’s a receipt book. He’s torn the tops off, but the carbons are all still in it. On the last page there are five numbers, and one of them’s got a little house drawn next to it. The carbon’s slipped. You can’t tell which.'); find(r, 'book'); jot(five_(r), 'From Quill’s receipt book.'); }
        else await tell(page(r));
      });
      lay('', by2(at, 34, 14), { label: 'His other shoes', bw: 0, bh: 0, over: [{ s: 'icons_72', dx: 0, dy: -8, k: 0.9 }] }, async () => { await tell(`A pair of shoes, under the table. He’ll have changed in a hurry. ${SHOES[target(r).biome]}`); find(r, 'shoes'); });
    } else if (h === n(r, 't') && !r.done) stand(quillP(), room());
    else if (h === n(r, 'w') && knows(r, 'him')) lay('pr_myst_20', nook(0.6), { label: 'A great many deeds', bw: 34, bh: 10 }, async () => { await tell(`Eleven deeds, nailed up in a row. They’re all for ${profile(h).name}. They’ve all got the same ribbon.`); await tell('Underneath, in eleven kinds of handwriting: “Right. We’re all here now. SOUP: Monday, Fenner. Tuesday, whoever. NEW ARRIVALS please bring a chair.”'); find(r, 'soup'); });
    else wrong(r, h, 'No sign of Quill here');
  },
  held: async (r, foe) => { const a = turn(foe, quillP()), say = by(a); await scene(async () => { look(a); await tell('All the paper ones blow away. The one that’s left sits down on his case.'); await say('All right. All right! It’s me. It’s mostly me.', 50); await say('Mind the waistcoat, it’s hired.'); await offer(r, a); }); },
  report: { jail: ['Ambrose Quill. In my cells. He’s sold two of them already.', 'It’s good money. Eleven people chipped in. One of them paid in soup.'], paid: ['You let him go.', 'I’ve had eleven letters this morning, withdrawing the complaint. One of them says he’s been to dinner. I don’t know what I’m supposed to do with that.', 'Somebody’s still paid the fee. Here.'] },
  ends: { jail: 'Ott’s got him. He’s very popular in there.', paid: 'He’s paying eleven people back, one at a time, in person. It takes ages. They keep feeding him.' },
  after: {
    jail: { card: 'FOR SALE, one cell, quiet neighbours, lovely light first thing. Apply A. Quill. (Don’t. — Ott)', say: ['They got Quill, then. I’ve still got the deed. It’s a nice ribbon.', 'He had a lovely voice. It’s a shame about everything he said with it.'] },
    paid: { card: 'A. QUILL, late of the property trade, begs to announce that he has given everybody’s money back and has never felt so ill.', say: ['Quill came back! He gave me my money. He cried. I gave him some of it back, for the crying.', 'He’s paid up. I went to look at the place anyway. They made me bring a chair.'] },
  },
  people: (r) => (r.done === 'paid' ? [quillP()] : []),
};
async function offer(r: Rec, a: Actor): Promise<void> {
  const say = by(a), W = n(r, 'w'); find(r, 'him');
  if (!knows(r, 'soup')) { await say(`Can I say one thing? You’ll hear I sold ${W} to eleven people. I did. I sold it eleven times.`); await say('But they went. That’s what nobody mentions. They all turned up. Have you been? You want to go and have a look at it before you go hitting people.'); if (!S.delta(G.save, W).visits) jot([W], 'The one Quill sold eleven times.'); }
  else { await hero('I’ve seen it. There’s a soup rota.'); await say('There’s a ROTA?', 47); await say('I thought they’d find a field and come home and shout at me. That’s what the shoes are for.'); }
  const c = await pick([
    knows(r, 'soup') && { t: '“Give them their money back. In person.”', tag: 'heart' }, { t: '“You’re coming with me.”', tag: 'fight' }, !knows(r, 'soup') && { t: `“I’ll go and look at ${W}.”`, tag: 'ask' },
  ], 'What happens to Ambrose Quill?');
  if (c === 0) {
    await say('In person? With them all looking at me?', 45); await hero('They’ll probably give you some soup.'); await say('That’s what I’m afraid of.'); await tell('He counts it out on the lid of the case, in eleven piles. He gets it right the first time. You get the feeling he’s always known exactly how much it was.');
    r.d.paid1 = 1; close(r, 'paid'); log('Quill’s going to give eleven people their money back. He asked if he could do it by post, and I just looked at him.');
  } else if (c === 1) { await say('Is there a window?'); await hero('I don’t know.'); await say('I’ll tell people there’s a window.'); G.ui.endTalk(); await G.ui.fade(true); a.gone = true; await tell('Ott’s got a room for it. Quill shakes his hand on the way in, and Ott checks his fingers afterwards.'); await G.ui.fade(false); close(r, 'jail'); log('Ambrose Quill’s in Ott’s cells. He called them “bijou”.'); }
  else if (c === 2) { await say('Good. I’ll be here. I’d run, but I’ve sat on my foot.'); }
}
STORY.quill = {
  safe: true, plain: true,
  before: async (a) => {
    const r = live('quill'), say = by(a); if (!r) return undefined;
    await scene(async () => {
      look(a); if (knows(r, 'him')) { await say(knows(r, 'soup') ? 'Well? You went. What did they say?' : 'Still here! I did think about it. I got as far as the table.'); await offer(r, a); return; }
      if (!r.d.met) { r.d.met = 1; await say('Now YOU look like somebody who’s tired of renting.', 44); await say(`I’ve got a garage. Workshop. One careful owner. It’s got its own ring, and the neighbours never knock.`); await hero('That’s my garage.'); await say('Then you’ll know how nice it is.'); } else await say('You again! I’ve reduced it.');
      const k = await pick([knows(r, 'book') && { t: 'Show him the receipt book', tag: 'ask' }, { t: '“Ambrose Quill. Eleven people want a word.”', tag: 'fight' }, { t: '“I’ll think about it.”', tag: 'bye' }]); if (k === 2) { await say('Don’t think too long. I’ve got somebody coming at two.'); return; }
      if (k === 0) await say('Ah. The carbons. I always say I’ll burn the carbons.'); else await say('Eleven? It was TEN when I left.');
      await say('Would you hold this?'); await tell('It’s a deed. It’s to nothing. By the time you’ve looked up there are three of him.'); begin('quill', a.x, a.y, { from: a });
    });
    return 'end';
  },
  greet: () => ['Nine people paid back, two to go. They MAKE you stay for pudding.', 'I’m selling guidebooks now. To places that are there. The margins are terrible.', 'Somebody gave me a key yesterday. To their house. In case I was passing. I had to go and sit down.'][S.day(G.save) % 3],
  topics: (a) => [{ t: 'How are the eleven?', tag: 'talk', run: async () => { await by(a)('They’ve asked me to be on the committee.'); await by(a)('I said I’d have to see the deeds.', 44); } }],
};

// ---- Old Marrow -------------------------------------------------------------------------------------------------------------------
const STEPS = 4;
/** The way he went: four places between where you come in and the far side, each one a walk from the last. */
function track(): P2[] {
  const m = G.map, c = m.centre, a0 = Math.atan2(m.spawn.y - c.y, m.spawn.x - c.x), R = Math.min(m.pw, m.ph) * 0.34;
  return Array.from({ length: STEPS }, (_, i) => { const a = a0 + 0.55 + i * 0.95; return clear(c.x + Math.cos(a) * R, c.y + Math.sin(a) * R * 0.85, 40, 500); });
}
let route: { m: unknown; at: P2[]; den: P2 } | null = null;
const way = () => { if (route?.m !== G.map) { const at = track(); route = { m: G.map, at, den: at[STEPS - 1]! }; } return route; };
const SIGN: ((from: string, far: number) => string[])[] = [
  (w, d) => ['A cart, on its side. It’s been hit once, dead square. The horse is fine. The horse is over there, eating.', `The prints come up from behind it, go straight through, and carry on ${w}. They’re deep, and there’s about ${d} paces of them before the ground gets hard.`],
  (w, d) => ['A boulder with a dent in it. There’s hide on the dent, and a lot of blood, and a big flat place in the dust next to it. He ran straight into this, and then he lay down here for a good long while.', `When he got up he went ${w}. He wasn’t running. Call it ${d} paces.`],
  (w, d) => ['He’s gone round in a circle here, over and over. There’s a spear in the middle of it. Half a spear. The other end isn’t anywhere about.', `He was scratching. He was trying to reach something on his own back. Then it’s ${w}, about ${d} paces, and one foot’s dragging.`],
];
export const marrow: Hunt = {
  id: 'marrow', title: 'Old Marrow', who: 'Old Marrow', art: 52, pay: 340, by: 'The hauliers',
  poster: 'OLD MARROW. Forty years on the bone road. Four hunters sent. Four spears not returned.',
  fits: () => true,
  plan: (r) => { r.d.a = number('marrow', 0, (p) => p.biome === 'bone' && !p.second && town(p)); jot([n(r, 'a')], 'Old Marrow’s been seen on the road.'); },
  town: (r) => n(r, 'a'), about: 'Old Marrow',
  said: () => [
    { k: 'turn', t: ['I’ve been charged by him. I’m still here because I stepped to the left.', 'He can’t turn, see. Once he’s going, he’s going. He went by me like a shed.'] },
    { k: 'never', t: ['My gran used to leave a bucket out for him. He never touched anybody then.', 'She said he only started after they sent the first hunter.'] },
  ],
  none: ['I’ve only heard him. It’s like somebody dropping a piano, and then the piano gets up.'],
  notes: { turn: 'He can’t turn once he’s running.', never: 'He never went for anybody until somebody sent a hunter.', s0: 'A cart, hit dead square. He runs in straight lines.', s1: 'He ran into a boulder, and it laid him out for a good while.', s2: 'He’s got something in his back that he can’t reach.', spears: 'Four spears. The oldest one’s got a maker’s mark on it from before the road was built.' },
  goal: (r) => (n(r, 'step') >= STEPS - 1 ? `Go ${String(r.d.w ?? 'on')} from the last of his tracks` : n(r, 'step') ? `Go ${String(r.d.w)}, about ${n(r, 'far')} paces` : 'Find Old Marrow’s tracks'),
  at: (r) => n(r, 'a'),
  spot: (r) => (n(r, 'step') ? undefined : G.map.byTag.get('hunt:spot') ?? way().at[0]),
  lay: (r, h) => {
    if (h !== n(r, 'a')) return; const { at, den } = way(), c = by2(den, 0, 0);
    for (let i = 0; i < STEPS - 1; i++) {
      const q = at[i]!, nx = at[i + 1]!; const legs = Math.max(3, Math.min(9, Math.round(Math.hypot(nx.x - q.x, nx.y - q.y) / 170))); for (let k = 1; k < legs; k++) { const d = k / legs; lay('pr_deep_8', clear(q.x + (nx.x - q.x) * d, q.y + (nx.y - q.y) * d, 20, 60), { alpha: 0.85, bw: 0, bh: 0, floor: true }); }
      lay(['pr_extra_4', 'pr_deep_1', 'pr_tale_7'][i]!, q, { label: ['A cart, on its side', 'A dent in a boulder', 'Half a spear'][i]!, bw: i === 2 ? 8 : 40, bh: 14 }, async () => {
        for (const t of SIGN[i]!(wind8(q, nx), paces(q, nx))) await tell(t); find(r, 's' + i);
        if (n(r, 'step') < i + 1) { r.d.step = i + 1; r.d.w = wind8(q, nx); r.d.far = paces(q, nx); }
      });
    }
    lay('pr_deep_8', clear(c.x + 40, c.y + 30, 20, 90), { alpha: 0.85, floor: true });
    // Nothing overhead, so you can see him coming.
    for (const q of G.map.props) if (!q.gone && !q.label && q.kind !== 'building' && !q.floor && Math.hypot(q.x - c.x, q.y - c.y - (q.sprite.startsWith('tr_') ? 60 : 0)) < 270) q.gone = true; G.map.rebuildSolid();
    // Something to run him into, and room to do it.
    for (const [dx, dy, s] of [[-150, -90, 'pr_deep_1'], [150, -80, 'pr_city_0'], [-170, 70, 'pr_city_0'], [160, 90, 'pr_deep_1'], [0, -150, 'pr_deep_1']] as const) { const q = clear(c.x + dx, c.y + dy, 34, 70); if (Math.hypot(q.x - c.x, q.y - c.y) < 260) lay(s, q, { bw: 44, bh: 22 }); }
    G.map.groups = G.map.groups.filter((g) => Math.hypot(g.x - c.x, g.y - c.y) > 380);
  },
  tick: (r) => { if (r.done || G.seed !== n(r, 'a') || G.kind !== 'world' || !n(r, 'step') || G.actors.some((a) => a.tag === 'wanted')) return; const { den } = way(), p = G.player; if (n(r, 'step') < STEPS - 1 && !n(r, 'seen')) return; if (Math.hypot(p.x - den.x, p.y - den.y) < 280 && [1, 2, 3, 4, 5].every((k) => G.map.solidAt(p.x + ((den.x - p.x) * k) / 6, p.y + ((den.y - p.y) * k) / 6) !== 2)) { r.d.seen = 1; begin('marrow', den.x, den.y - 30); G.ui.banner('Old Marrow', undefined); G.sfx('growl'); } },
  held: async (r, a) => {
    await scene(async () => {
      look(a); await tell('He goes down on his front knees, and then all the way.'); await tell('There are four spears in his back. They aren’t yours. One of them’s so old the wood’s gone grey, and there’s bone grown round it.'); find(r, 'spears');
      const c = await pick([{ t: 'Pull them out', tag: 'heart' }, { t: 'Finish it', tag: 'fight' }], 'He’s watching you.');
      if (c === 0) {
        G.sfx('growl', a.x, a.y, 0.6); await tell('He could take your arm off. He lets you know that. You put your foot on his shoulder and pull.'); await wait(0.6); await tell('One. Two. The third one takes both hands.'); await wait(0.6);
        await tell('The old one comes out all at once, and you sit down.'); G.sfx('heal'); await tell('He doesn’t get up for a while. Then he puts his head down, and all the breath goes out of him, about forty years of it.'); await tell('He goes off across the white ground at a walk. He goes round a rock. You’ve never seen him go round anything.');
        a.gone = true; G.addFx({ sprite: 'fx_13', x: a.x, y: a.y, dur: 0.6, scale: 1.4, grow: 0.6, ground: true }); close(r, 'eased'); G.award('bone', 4); log('Old Marrow had four spears in him. Everybody who went to stop him charging left another one in. I took them out.');
      } else { G.sfx('kill'); await tell('It’s quick. It’s very quiet afterwards.'); await tell('You take one tooth, because nobody’ll believe you.'); a.gone = true; G.save.kills++; close(r, 'dead'); G.award('bone', 10); log('Old Marrow’s dead. He had four other people’s spears in him. I’d have charged, as well.'); }
    });
  },
  report: { eased: ['What d’you mean, “walked”?', 'Forty years. And nobody thought to look at his back.', 'I sent two of those, you know. Two of the four. Take your money.'], dead: ['That’s his tooth all right. I’d know it. There’s a bit of my cart in it.', 'Good. That’s good. I thought I’d feel more pleased.'] },
  ends: { eased: 'He walks about now. He’s been seen going round things.', dead: 'The bone road’s quiet. Somebody still puts a bucket out.' },
  after: {
    eased: { card: 'HAULIERS PLEASE NOTE. The large animal asleep on the bone road is NOT a hazard. Go round him. He’d go round you.', say: ['Old Marrow’s in our bottom field. He’s eating the hedge. We’re letting him.', 'I put the bucket out again. It was empty this morning.'] },
    dead: { card: 'BONE ROAD OPEN. Both directions. Quiet the whole way.', say: ['It’s very quiet at night, with him gone. I didn’t think I listened for him. I did.', 'The road’s safe. My gran won’t talk to anybody.'] },
  },
};

// ---- Subject Eleven ---------------------------------------------------------------------------------------------------------------
const marnP = (x = 0, y = 0): Person => cast('marn', 'Dr Marn', 'marn', 'scholar', ['proud', 'bitter'], 4, { x, y }, -1, { ...still, story: 'marn', title: 'Private research', likes: ['tea', 'book', 'lens'], pitch: 1.1 });
const elevenP = (x = 0, y = 0): Person => cast('eleven', 'Eleven', 'eleven', 'child', ['curious', 'timid'], 3, { x, y }, -1, { ...still, story: 'eleven', title: 'Eleven', likes: ['toy', 'record', 'book'], pitch: 1.35 });
const CRAYON: Record<Biome, string> = {
  frost: 'white hills, and it’s left the trees blank', ash: 'a mountain with an orange hat on', verdant: 'trees. It’s used the green right down to the paper', fungal: 'mushrooms, with a person next to them for size. The person’s very small', glass: 'yellow sand, with stars in it', drowned: 'a house, with blue up to the windowsills', meadow: 'a green field and a yellow sun, with a face on',
  crystal: 'pink spikes, going “MMMMM”', city: 'grey boxes, with all the windows crossed out', neon: 'lots of words in lots of colours. The words don’t say anything', reef: 'fish. The fish are above the houses', autumn: 'red trees, and red on the ground, and a person throwing it', sky: 'a house on a cloud. There’s a rope', bloom: 'a flower with a door in it', bone: 'white ribs, as big as a church, and somebody waving out of them',
};
const SHAPE: Record<WorldProfile['landform'], string> = { island: 'one brown lump, with blue all round', valley: 'two big slopes with a gap down the middle', river: 'one blue line, straight across', ring: 'a blue ring, like a doughnut', archipelago: 'lots of brown spots on blue', plain: 'one flat line. It’s used a ruler', spiral: 'a blue swirl, like a snail', delta: 'a blue hand with too many fingers', lakes: 'blue spots all over, like measles', causeway: 'a row of brown stones going across blue' };
export const eleven: Hunt = {
  id: 'eleven', title: 'Subject Eleven', who: 'Subject Eleven', art: 48, pay: 380, by: 'Dr Marn, private research',
  poster: 'ESCAPED: one (1) subject. It’s killed a man. Do not talk to it. It will only talk back.',
  fits: (s) => S.renown(s) >= 3,
  plan: (r) => { five(r, 'eleven', (p) => p.people < 4 || town(p)); r.d.a = number('eleven', 9, away, five_(r)); jot([n(r, 'a')], 'Dr Marn’s laboratory.'); },
  notes: {
    marn: 'Dr Marn says it killed her assistant, Peter, and got out through the wall.', list: (r) => page(r), draw1: (r) => `It’s been drawing a place. There’s ${CRAYON[target(r).biome]}.`, draw2: (r) => `The same place from high up: ${SHAPE[target(r).landform]}.`,
    card: 'There’s a leaving card in the bin. “Good luck in the new job, Peter!” It’s only signed by one person, in crayon.', game: 'There’s a game of draughts set up, with two chairs. Black’s winning. Black’s using crayon.',
    him: (r) => `Eleven’s in ${target(r).name}, ${n(r, 't')}. It wasn’t hiding. It was looking for Peter.`,
  },
  goal: (r) => (n(r, 'free') ? 'Go back and talk to Dr Marn' : knows(r, 'him') ? 'Eleven’s waiting' : knows(r, 'list') ? 'Work out which place it’s been drawing' : 'See Dr Marn, and look at the cell'),
  at: (r) => (n(r, 'free') ? n(r, 'a') : knows(r, 'him') ? n(r, 't') : knows(r, 'list') ? undefined : n(r, 'a')),
  spot: (r) => (G.seed === n(r, 'a') ? G.person('marn') : G.person('eleven')),
  lay: (r, h) => {
    if (h === n(r, 'a')) {
      const c = site(240, 170, 0.5); if (r.done !== 'free') { stand(marnP(), foot(c.x - 84, c.y + 34)); }
      lay('pr_common_7', by2(c, -96, 0), { label: 'A computer', bw: 24, bh: 10 }, 'TEST 1, passed. TEST 2, passed. TEST 3, passed. It goes on like that. At the bottom it says, “TEST 212. Subject asked if it could stop now. Passed.”');
      lay('pr_common_8', by2(c, 72, -8), { label: 'A very small bed', bw: 30, bh: 14 }, 'It’s made. The corners are tucked in, properly, all four. The blanket’s got 11 on it.');
      lay('pr_echo_4', by2(c, 20, -26), { label: 'Drawings on the wall', bw: 20, bh: 8 }, async () => { const t = target(r); await tell(`Crayon, on the plaster, low down. There’s the same place over and over. It’s ${CRAYON[t.biome]}.`); await tell(`Next to it, there’s the place from high up. ${SHAPE[t.landform].replace(/^./, (x) => x.toUpperCase())}.`); find(r, 'draw1'); find(r, 'draw2'); });
      lay('pr_life_6', by2(c, 0, 36), { label: 'A game, half played', bw: 24, bh: 10 }, async () => { await tell('A draughts board, with a chair at each side. One of the chairs has three books on it, so that somebody can see over the table.'); await tell('It’s black’s turn. You don’t play draughts with something you’re frightened of.'); find(r, 'game'); });
      lay('pr_life_17', by2(c, 110, 36), { label: 'The bins', bw: 24, bh: 10 }, async () => { await tell('Printouts. Tea bags. A card with a boat on it. “GOOD LUCK IN THE NEW JOB, PETER!”'); await tell('It’s been signed once, in purple crayon, by somebody who’d only just been shown how to do an E. The date on it’s after the date on the poster.'); find(r, 'card'); });
    } else if (h === n(r, 't')) { if (!r.done) stand(elevenP(), room()); } else wrong(r, h, 'Nobody’s been drawing here');
  },
  held: async (r, foe) => { const a = turn(foe, elevenP()), say = by(a); await scene(async () => { look(a); await tell('It sits down, all at once, with its legs out in front of it.'); await say('That’s all the ones I know.'); await say('Did I pass?', 45); await sort(r, a); }); },
  report: {
    free: ['Marn’s withdrawn the complaint, and she’s paid the fee, and she’s asked me if I know anywhere that sells crayons.', 'I don’t ask. It’s in the job. You don’t ask.'], back: ['Collected and delivered. Signed for in triplicate.', 'She paid extra. She never pays extra. I’ve been looking at it all morning, and I don’t like it.'],
  },
  ends: { free: 'Eleven goes where it likes. It’s been told about Thursdays, and it’s in favour of them.', back: 'It’s back in the room with the bed. TEST 213, passed.' },
  after: {
    free: { card: 'WANTED: someone to play draughts with. Must not mind losing. Ask for ELEVEN. (The number’s in crayon.)', say: ['That doctor’s changed. She’s bought a second chair. A big one.', 'Something small and blue waved at me from the laboratory window. So I waved.'] },
    back: { card: 'LABORATORY ASSISTANT REQUIRED. The last one is NOT dead. Must like drawing.', say: ['They’ve bricked up the wall at the laboratory. You can hear it tapping. It taps whatever you tap.', 'There’s drawings coming under that door now. They’re all of the same person. It’s you, I think. You’re waving.'] },
  },
  people: (r) => (r.done === 'free' ? [elevenP()] : []),
};
async function sort(r: Rec, a: Actor): Promise<void> {
  const say = by(a); if (find(r, 'him')) { await hero('They told me you’d killed somebody. Peter.'); await say('Peter?', 47); await say('Peter went to do boats. He had a card. I signed it.'); await say('He said there was a place he’d show me one day, and he drew it on the wall so I’d know it. I found it! He isn’t here. I expect it’s the wrong day.', 45); } else await say('Is it time for the next one?');
  const c = await pick([{ t: '“There aren’t any more tests.”', tag: 'heart' }, { t: '“I’ve got to take you back.”', tag: 'fight' }, { t: '“Wait here for me.”', tag: 'bye' }]);
  if (c === 0) { await say('None?'); await hero('None.'); await tell('It thinks about it. It’s never had to think about that one.'); await say('What do people do, then?'); await pick([{ t: '“Whatever they like. It takes a while to get used to.”', tag: 'heart' }, { t: '“They play draughts, mostly.”', tag: 'joke', run: () => say('I’m EXTREMELY good at draughts.', 44) }]); r.d.free = 1; await say('Will you tell her? She’ll be cross. She’s always cross when it’s nearly teatime.'); G.toast('Go back and talk to Dr Marn', 57); G.persist(); }
  else if (c === 1) { await say('Oh. All right.'); await tell('It puts its hand in yours. It’s cold, and it’s holding on exactly as hard as you are.'); G.ui.endTalk(); await G.ui.fade(true); a.gone = true; await tell('Dr Marn has you sign for it in three places. It waves, through the little window. It’s doing your wave.'); await G.ui.fade(false); close(r, 'back'); log('I took Subject Eleven back. It hadn’t killed anybody. I knew that by then.'); }
  else await say('Is that a test?');
}
STORY.eleven = {
  safe: true, plain: true,
  before: async (a) => {
    const r = live('eleven'), say = by(a); if (!r || n(r, 'free')) return undefined;
    await scene(async () => {
      look(a); if (knows(r, 'him')) { await sort(r, a); return; }
      await tell('It’s about as high as your elbow, and it’s looking at the view very hard. It looks round.'); await say('Hello.'); await hero('Hello.'); await say('Hello!', 44); await say('You’ve got a thing for hitting with. Is it a test? It’s usually a test.');
      const c = await pick([knows(r, 'game') && { t: '“It’s your turn. You’re black.”', tag: 'heart' }, { t: '“You’re supposed to come with me.”', tag: 'fight' }, { t: '“Not today.”', tag: 'bye' }]);
      if (c === 0) { await say('You’ve seen it! Have you touched it? Nobody’s to touch it.'); await say('Two over, and then one, and then I take all of yours. I’ve been thinking about it the whole time.'); await tell('It draws a board in the dirt. It takes eleven minutes. You lose, and then you lose again.'); r.d.kind = 1; await sort(r, a); return; }
      if (c === 1) { await say('Then it IS a test. I’m good at those. You do one first.'); begin('eleven', a.x, a.y, { from: a }); } else await say('Not today! That’s what Peter used to say.', 44);
    });
    return 'end';
  },
  greet: () => ['I’ve had a WHOLE day with nothing in it. I put a stick in it.', 'I waved at a man and he fell over. I helped.', 'I’m doing what I like. Today I like doors.', 'Dr Marn comes on Thursdays. She’s getting better. She nearly took one of my men.'][S.day(G.save) % 4],
  topics: (a) => [{ t: 'Play it at draughts', tag: 'talk', run: async () => { await tell('You last nine moves.'); await by(a)(['You were very good. I’m saying that because Dr Marn says you’re meant to.', 'You moved that one last time as well. It didn’t work then EITHER.'][S.day(G.save) % 2]!, 44); } }, { t: 'Did you find Peter?', tag: 'ask', run: async () => { await by(a)('He sent me a boat! It’s in a bottle. I don’t know how to get it out. I don’t think you’re meant to.'); } }],
};
STORY.marn = {
  safe: true, plain: true,
  before: async (a) => {
    const r = rec('eleven'), say = by(a); if (!r || r.done) return undefined;
    await scene(async () => {
      look(a);
      if (n(r, 'free')) {
        await say('You’re by yourself. Where is it?'); await hero('Where’s Peter?'); await say('I told you. It—');
        const c = await pick([knows(r, 'card') && { t: 'Give her the leaving card', tag: 'ask' }, knows(r, 'game') && { t: '“Who was winning at draughts?”', tag: 'ask' }, { t: '“It signed his leaving card.”', tag: 'ask' }]);
        if (c === 0) await tell('She takes it. She reads it, though there’s hardly anything on it. She puts her thumb over the E.'); if (c === 1) { await say('It was. It’s always winning. I said we’d finish it after the budget meeting.'); } if (c === 2) await say('It wasn’t supposed to know what a leaving card was.');
        await say('Nobody comes for a missing thing. I tried that. I put “LOST”. Nobody came. You put “It’s killed a man”, and there’s somebody at the door by lunchtime.', 45);
        await hero('You could have put “Please”.'); await say('I didn’t think of it as… I’d numbered it.');
        const k = await pick([{ t: '“It likes Thursdays.”', tag: 'heart' }, { t: '“Leave it alone.”', tag: 'fight' }]);
        if (k === 0) { await say('Does it? What does it do on them?'); await hero('Nothing. It’s thrilled.'); await say('Would it mind if I… I could bring the board.'); await hero('You could ask it.'); await tell('She writes down “ASK IT”. She underlines it.'); } else { await say('Yes. I expect that’s right.'); await say('Will you give it its blanket?', 45); }
        close(r, 'free'); log('Peter isn’t dead. He’s in boats. Dr Marn made it up, because nobody comes for a thing that’s only lost.'); return;
      }
      if (!knows(r, 'marn')) {
        await say('You’re from the bounty office. Good. You’ll want a photograph. There isn’t one. It wouldn’t keep still, or rather, it kept still exactly when I did.');
        await say('It copies. That’s all it does. Whatever you do to it, it’s got it, and you’ll have to think of something else. It’s only got room for one thing at a time.'); await say('It killed my assistant. Peter. Then it went through that wall.'); find(r, 'marn');
        await say('It hums on a frequency. My instrument’s heard it in five places. It can’t be in five places. One of them’s right.'); find(r, 'list'); jot(five_(r), 'Dr Marn’s instrument heard it.'); await say('Look at whatever you like. Don’t look at the bins.'); return;
      }
      await say(knows(r, 'card') ? 'You’ve been in the bins.' : 'Well? It isn’t going to come back by itself.', 50);
      if (knows(r, 'card')) { await hero('Peter got a new job.'); await say('…Bring me the subject, and we’ll talk about Peter.'); }
    });
    return 'end';
  },
  greet: () => (rec('eleven')?.done === 'free' ? ['Is it Thursday? I’ve bought biscuits. I don’t know what it eats. It’s never come up.', 'I lost in nine moves. It said I was very good.'] : ['The work’s going very well. Kindly don’t tap on the glass.', 'It’s drawn a door. On the wall. It keeps trying the handle.'])[S.day(G.save) % 2],
  topics: () => [],
};

// ---- Breaking and Entering ---------------------------------------------------------------------------------------------------------
const sabineP = (x = 0, y = 0): Person => cast('sabine', 'Sabine Ro', 'sabine', 'hunter', ['proud', 'loyal'], 6, { x, y }, -1, { ...still, story: 'sabine', title: 'Unlicensed', likes: ['whisky', 'bread', 'watch'], pitch: 0.98 });
/** A number with a hole in it, which only one digit fits. */
const variants = (q: number, i: number): number[] => Array.from({ length: 10 }, (_, d) => Number(String(q).slice(0, i) + d + String(q).slice(i + 1))).filter((v) => v !== q);
const holed = (q: number, i: number): string => String(q).slice(0, i) + '_' + String(q).slice(i + 1);
const only = (i: number, same: (a: WorldProfile, b: WorldProfile) => boolean) => (p: WorldProfile): boolean => !p.second && variants(p.seed, i).every((v) => !isAuthored(v) && !same(profile(v, G.save.zero), p));
const GLIMPSE = (b: Biome): string => ({ frost: 'snow blowing in', ash: 'grey flakes coming through, and a red glow under everything', verdant: 'trees, close together, and something wet dripping off them', fungal: 'mushrooms the size of houses', glass: 'yellow glare, and sand like broken bottles', drowned: 'roofs, with water between them', meadow: 'grass. Just grass, and a lark', crystal: 'pink spikes, humming', city: 'broken office blocks, and fog', neon: 'signs. Hundreds of signs, in the rain', reef: 'a fish, looking back at you', autumn: 'red leaves, blowing through', sky: 'no ground at all, and a rope', bloom: 'a petal, the size of a door', bone: 'ribs, as big as a church' }[b]);
const scar = (r: Rec, at: P2, k: 1 | 2): void => {
  const q = n(r, k === 1 ? 'b' : 't'), i = k === 1 ? 1 : 2, W = profile(q, G.save.zero);
  lay('pr_myst_16', at, { label: 'A hole that hasn’t quite shut', bw: 0, bh: 0, floor: true, light: { r: 60, c: '#7ff5e0', dy: -10 } }, async () => {
    await tell(`The grass is burnt in a ring. In the middle there’s a crack about as long as your hand, with somewhere else on the other side of it. ${k === 1 ? `You can see ${GLIMPSE(W.biome)}.` : `There’s a wind coming out of it, and the wind’s wrong. ${LAWTELL[W.law!]}`}`);
    await tell(`The number’s scorched round the edge, back to front. One of the digits has burnt right through. ${holed(q, i)}.`); find(r, 'scar' + k); if (k === 2) find(r, 'rope');
    if (k === 2) await tell('There’s a rope lying by it, with knots along it, a yard apart. The knots are worn shiny. Some of them are at the right height for somebody about four.');
  });
};
const LAWTELL: Record<string, string> = { lowgrav: 'A pebble comes through. It takes its time landing.', night: 'It’s the middle of the day here. In there, it’s as dark as a cupboard, and somebody’s got a lamp lit as if that’s normal.', noon: 'The shadows in there are all straight down, and none of them’s moving.', giants: 'Something breathes in, on the other side. The whole crack whistles.', tiny: 'Something the size of a thumb runs through, sees you, and runs back.', storm: 'Your hair stands up. There’s a flash, and then another one, before you’ve counted one.', bounty: 'There’s ore lying about in there, in heaps, as if somebody had delivered it twice.', gentle: 'There’s a wolf in there. A rabbit’s sitting on it.', swift: 'A leaf goes past in there about twice as fast as a leaf ought to.', doubles: 'There’s a bird on a post. There’s another one on another post. They scratch at the same time.', brittle: 'A twig snaps in there, and it goes on snapping for quite a while.', garden: 'It smells of mint. Every crack in the ground’s got something growing in it.' };
export const sabine: Hunt = {
  id: 'sabine', title: 'Breaking and Entering', who: 'Sabine Ro', art: 62, pay: 420, by: 'What’s left of Customs',
  poster: 'SABINE RO. Has a portal gun. No licence. Removes persons from places without the correct form.',
  fits: (s) => S.scanLevel(s) >= 1 && S.renown(s) >= 3 && !!s.story.gun,
  plan: (r) => {
    r.d.a = number('sabine', 0, (p) => p.people >= 1); r.d.b = number('sabine', 1, (p) => only(1, (a, b) => akin(a.biome, b.biome))(p), [n(r, 'a')]);
    r.d.t = number('sabine', 2, (p) => !!p.law && only(2, (a, b) => a.law === b.law)(p), [n(r, 'a'), n(r, 'b')]); jot([n(r, 'a')], 'Sabine Ro was seen here.');
  },
  notes: {
    scar1: (r) => `The first hole goes to ${knows(r, 'scar2') ? n(r, 'b') : holed(n(r, 'b'), 1)}. I could see ${GLIMPSE(profile(n(r, 'b'), G.save.zero).biome)}. There are only ten numbers it could be, and I’ve got a scanner.`,
    scar2: (r) => `The second one goes to ${r.d.met ? n(r, 't') : holed(n(r, 't'), 2)}. ${LAWTELL[profile(n(r, 't'), G.save.zero).law ?? '']}`, rope: 'A rope with knots in it, worn smooth by a lot of hands. Some of them were small.',
    truth: 'She goes to places that have stopped answering, and gets people out. She doesn’t fill in the form.',
  },
  goal: (r) => (knows(r, 'scar2') ? `Work out the missing digit: ${holed(n(r, 't'), 2)}` : knows(r, 'scar1') ? `Work out the missing digit: ${holed(n(r, 'b'), 1)}` : 'Find where Sabine Ro went through'),
  at: (r) => (r.d.met ? n(r, 't') : knows(r, 'scar1') ? undefined : n(r, 'a')),
  lay: (r, h) => {
    if (r.done) return; if (h === n(r, 'a')) scar(r, nook(0.5), 1); else if (h === n(r, 'b') && knows(r, 'scar1')) scar(r, nook(0.5), 2);
    else if (h === n(r, 't') && knows(r, 'scar2')) { const c = site(300, 220, 0.6); lay('pr_common_4', by2(c, 70, -10), { bw: 20, bh: 10, light: { r: 90, c: '#ffb45e', dy: -10, flicker: true } }); lay('pr_echo_10', by2(c, -90, -70), { label: 'A washing line', bw: 40, bh: 6 }, 'Nine shirts, in nine sizes. The smallest one’s got a duck on it.'); stand(sabineP(), foot(c.x, c.y + 20)); }
    else { const L = knows(r, 'scar2') ? variants(n(r, 't'), 2) : knows(r, 'scar1') ? variants(n(r, 'b'), 1) : []; if (L.includes(h)) G.toast('She didn’t come through here', 62); }
  },
  held: async (r, foe) => {
    const a = turn(foe, sabineP()), say = by(a);
    await scene(async () => {
      look(a); await tell('She drops the gun. It’s the same as yours. The grip’s worn in the same place.'); await say('Go on, then. What’s Customs paying these days?'); find(r, 'truth'); r.d.met = 1;
      await say('Nine towns that don’t answer the phone. I went and knocked. There’s always somebody, usually one person in a cellar who thinks they’re the last.', 45); await say('There’s a form for getting them out. It takes six weeks. So I skip it.');
      if (G.save.lit.length) { await hero('I’ve been ringing them.'); await say('That’s YOU?', 47); await say(`I got to ${G.profile(G.save.lit[0]!).name} with a rope over my shoulder, and they gave me a cup of tea and said it’d been seen to.`); }
      const c = await pick([{ t: '“I never found you.”', tag: 'heart' }, { t: '“You can tell Ott about the form.”', tag: 'fight' }]);
      if (c === 0) {
        await say('No. Nobody ever does.'); const k = await pick([{ t: '“Next time, ring me. I’ve got one of those as well.”', tag: 'heart' }, { t: '“What’s it worth?”', tag: 'coin' }]);
        if (k === 0) { r.d.friend = 1; await say('I don’t work with people.'); await tell('She picks the gun up. She doesn’t point it at anything.'); await say('What’s your number?'); } else { await say('Ha! All right. That’s fair. That’s a crystal I was keeping for best.', 44); G.award('rift', 5); }
        close(r, 'deal'); log('I never found Sabine Ro. I’ve told Ott, and I’ve told him twice.');
      } else { await say('I’ll tell him. I’ll tell him all nine names. He’ll need a bigger form.'); G.ui.endTalk(); await G.ui.fade(true); a.gone = true; await tell('She walks in by herself, and puts the gun on Ott’s desk, and next to it she puts a small shirt with a duck on it.'); await G.ui.fade(false); close(r, 'taken'); log('Sabine Ro’s been brought in. She’s asked for a pen. She’s asked for a lot of paper.'); }
    });
  },
  report: { deal: ['You never found her.', 'You’ve got rope burns on your hands.', 'No, no. I’ll put “never found”. Expenses only. It’s funny, I’ve sent six people after her, and they’ve all come back with rope burns.'], taken: ['There she is. She’s filled in forty of those forms since breakfast. They’re all correct. Nobody’s ever filled one in correctly.', 'I’m going to have to let some of these people in. Here. Take it before I think about it.'] },
  share: { deal: 0.35 },
  ends: { deal: 'Nobody’s ever found her. Quite a lot of people have been found by her.', taken: 'She does it from a desk now, with a form for every one. It takes six weeks. Somebody’s still going ahead with a rope.' },
  after: { deal: { card: 'FOUND, in a cellar, a family of five and a cat. Whoever left them at the ring with a flask, thank you. It was good soup.', say: ['There was a ring of burnt grass here. Somebody’s planted it up.', 'Two people came through that hole on a rope. They didn’t stop. They said they were returning a shirt with a duck on it.'] }, taken: { card: 'ROW C, SEATS 4 TO 9: your form’s been approved. Please collect your grandmother.', say: ['They got that woman with the gun, I hear. My cousin says she got HIM out. So I don’t know what I think.', 'That burnt ring’s closed up. I keep looking at it. I don’t know what I’m expecting.'] } },
  people: (r) => (r.done === 'deal' && r.d.friend ? [sabineP()] : r.done === 'taken' ? [sabineP()] : []),
};
STORY.sabine = {
  safe: true, plain: true,
  before: async (a) => {
    const r = live('sabine'), say = by(a); if (!r) return undefined;
    await scene(async () => {
      look(a); await say(r.d.fought ? 'Back again. You’re keen.' : 'That’s close enough. I know that coat. It’s a Customs coat.'); if (!r.d.fought) await hero('It’s my coat.'); r.d.fought = 1;
      const c = await pick([{ t: '“There’s a poster of you.”', tag: 'fight' }, knows(r, 'rope') && { t: '“Whose is the little shirt?”', tag: 'heart' }, { t: 'Back away', tag: 'bye' }]);
      if (c === 2) return; if (c === 1) await say('Don’t you touch that. He’s asleep.', 50); else await say('Is it a good likeness?'); await say('My people come through in ten minutes, all of them. You’re not going to get in the way for those ten minutes.'); begin('sabine', a.x, a.y, { from: a });
    });
    return 'end';
  },
  greet: () => (rec('sabine')?.done === 'taken' ? ['Six weeks! I had a woman out of a well in six MINUTES. Sign here.', 'I’ve got a stamp. I didn’t want a stamp. It’s a very good stamp.'] : ['I’m not here. If anybody asks, you never found me.', 'I rang a bell yesterday. One of yours. They made me stay for tea. I’m three towns behind.'])[S.day(G.save) % 2],
  topics: (a) => [{ t: 'Who did you get out first?', tag: 'talk', run: async () => { await by(a)('Me.'); await by(a)('It was my cellar. Nobody came for nine weeks. I found the gun on the tenth.', 45); } }],
};

// Nothing has ever happened here. That's what's the matter with it, and it's also what's right with it.
import { chatter, put } from '../../game/echoes.ts';
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import { STORY, type Topic } from '../../game/talk.ts';
import type { Actor } from '../../game/actor.ts';
import type { Person } from '../../world/people.ts';
import { by, calls, cast, hero, log, message, pick, tell, wait } from '../lib.ts';
import { foot, lay } from '../mysteries/lib.ts';
import { deco, finished, flag, flat, house, mow, past, road, setFlag, still, type Place } from './lib.ts';

/** What Number 7 has borrowed, and who's been too polite to mention it. */
const LENT = {
  dish: { who: 'maureen', name: 'the big saucepan', label: 'A big saucepan', t: 'There’s tape on the bottom. “No. 2. No hurry!!” The tape’s gone yellow.' },
  ladder: { who: 'derek', name: 'the ladder', label: 'A ladder', t: 'It’s been in here so long that somebody’s hung coats on it. They’re your coats.' },
  level: { who: 'geoff', name: 'the good hammer', label: 'The good hammer', t: 'It’s got its own nail, with its outline drawn round it. GEOFF’S, it says, inside the outline. Nobody could say you’d hidden it.' },
  book: { who: 'priya', name: 'the library book', label: 'A library book', t: '“Portals and Gateways of the Cotswolds.” It’s due back. It’s been due back for nine years.' },
} as const;
type Lent = keyof typeof LENT; const ALL = Object.keys(LENT) as Lent[], X: Record<string, [number, number]> = {};
const has = (k: Lent) => flag('got_' + k) > 0 && !flag('ret_' + k), back = () => ALL.filter((k) => flag('ret_' + k)).length;
type Say = (t: string, e?: number) => Promise<void>;
/** They think you're somebody else, and they're nearly right. */
const FIRST: Record<string, string[]> = {
  maureen: ['You’re back early! I thought it was Thursday.', 'You’ve caught the sun. Or is it something else? It doesn’t matter. The fish is fine. I’ve been in twice.'],
  derek: ['Back already? Forget something?', 'Don’t tell me. It was the passports. It’s always the passports.'],
  lorraine: ['Oh, good. You can settle something. Is that hedge straight?'],
  priya: ['Hello, you. How was the seaside? Did she go in?', 'She did, didn’t she. All the way in. And then she shook herself on somebody.'],
  geoff: ['Ah. Good. I was about to put your bins out. It’s a Tuesday this week. They wrote.'],
};
const HAND: Record<Lent, string[]> = {
  dish: ['My pan! I’d given it up. I’d had a little service.', 'You had it the night of the boiler. You did all of us a pie. It was horrible. We ate every bit.'],
  ladder: ['There she is. I’ve been up on a wheelie bin since March.', 'You know that’s how I came to knock? That first time?'],
  level: ['Hm. Yes. That’s her.', 'I didn’t like to ask. I’ve been managing with a shoe.'],
  book: ['Nine years! I work there! I’ve been renewing it for you every three weeks!', 'Did you ever finish it? You said there was a good bit about doors.'],
};
async function night(say: Say): Promise<void> {
  setFlag('night');
  await say('It was a Thursday. It was hammering down. You’d got that hoop of yours all wired up, and your finger on the button. I could see you through the window.');
  await say('I only came round because it was raining in my loft.'); await say('You said, “Can it wait, Derek?” And I said, “Not really, no.” So you came, and you held the torch.');
  await say('Then Maureen did a tea. Then it was two in the morning. You said you’d do your button tomorrow.');
  await hero('And did I?'); await say('Well, no. Tomorrow was Geoff’s fence.', 44);
  await tell('You think about a wet Thursday, and a finger on a button, and nobody at the door.');
}
const errand = (id: string, say: Say): Topic[] => ALL.filter((k) => LENT[k].who === id && has(k)).map((k) => ({ t: `Give back ${LENT[k].name}`, tag: 'quest' as const, run: async () => {
  setFlag('ret_' + k); G.sfx('quest'); for (const t of HAND[k]) await say(t); if (k === 'ladder') await night(say);
  if (back() === ALL.length) { G.ui.endTalk(); G.toast('Derek’s lighting the barbecue', 57); G.persist(); dress(); }
} }));
const chat: Record<string, { ask: string; t: string[] }[]> = {
  maureen: [{ ask: 'What’s it like, living here?', t: ['Quiet. Well. There’s the hedge.', 'I’ve been here forty-one years. I’ve been to all of their weddings, and one of their arrests.'] }, { ask: 'What do I do all day?', t: ['You mend things, love. You mend things and you go on holiday, and you bring me back a tea towel.', 'You do go a bit quiet, now and then. We send Derek round.'] }],
  derek: [{ ask: 'Nice lawn.', t: ['It’s all in the stripes. You go up, and then you go down.', 'Geoff goes ACROSS.'] }, { ask: 'Anything ever happen round here?', t: ['There was a man selling a brush.', 'It was a good brush. He sold me two.'] }],
  lorraine: [{ ask: 'It looks straight to me.', t: ['Thank you. THANK you. Derek! It’s straight!', 'It’s not, is it?'] }, { ask: 'Do you ever want to be somewhere else?', t: ['I went to Portugal. It had a hedge.', 'Every Sunday, about four o’clock. It goes off if you put the kettle on.'] }],
  priya: [{ ask: 'Busy at the library?', t: ['A man asked me for a book with a blue cover. We found it. It took us two days. He cried.'] }, { ask: 'Am I happy? Here?', t: ['What a thing to ask.', 'You whistle. You don’t know you do it. You stop when you see anybody listening.'] }],
  geoff: [{ ask: 'What are you up to?', t: ['Watching the road.', 'Nothing yet.'] }, { ask: 'I’m not who you think I am.', t: ['No. You’ve got a different walk. I clocked it when you came round the corner.', 'You’ve been on your own a lot, haven’t you? It shows in the shoulders. Well. You’re here now. Mind the kerb.'] }],
};
for (const id of Object.keys(FIRST)) STORY['sec.' + id] = {
  plain: true, safe: true,
  before: async (a) => { if (flag('met_' + id)) return 'menu'; setFlag('met_' + id); const say = by(a); for (const t of FIRST[id]!) await say(t); if (!flag('knows')) { setFlag('knows'); await pick([{ t: '“I think you mean somebody else.”', tag: 'talk', run: () => say(id === 'geoff' ? 'If you say so.' : 'You ARE funny. It’s that house, there. The one the wrong way round. The key’s under the gnome.') }, { t: 'Go along with it', tag: 'ask', run: async () => { await hero('…Yes. I forgot something.'); await say('It’ll be the key. It’s under the gnome.'); } }]); } return 'menu'; },
  greet: () => (flag('bbq') ? pickGreet(id) : { maureen: 'Are you eating? You don’t look as if you’re eating.', derek: 'Lovely drying weather.', lorraine: 'Look at it from here. No. From HERE.', priya: 'You’re going to make me late. I don’t mind.', geoff: 'Still nothing.' }[id]),
  topics: (a): Topic[] => { const say = by(a); return [...errand(id, say), ...(flag('bbq') || back() < ALL.length || id !== 'derek' ? [] : [{ t: 'Something smells good', tag: 'heart' as const, run: () => tea(a) }]), ...chat[id]!.map((q) => ({ t: q.ask, tag: 'talk' as const, run: async () => { for (const t of q.t) await say(t); } }))]; },
};
const pickGreet = (id: string): string => ({ maureen: 'There’s a plate in the oven for you. There’s always a plate in the oven.', derek: 'You know where the ladder is.', lorraine: 'I’ve let it go wavy. I think I like it.', priya: 'You were whistling.', geoff: 'Somebody came by. It was you. So that’s one thing.' } as Record<string, string>)[id]!;
/** Nothing happens. It takes all evening. */
async function tea(a: Actor): Promise<void> {
  const say = by(a); await say('You’re stopping. It isn’t a question. Geoff’s done his potatoes.'); G.ui.endTalk(); await G.ui.fade(true); while (G.hour < 18.5 || G.hour > 20) G.save.clock += 30; G.player.hp = G.player.maxHp; await wait(0.5); await G.ui.fade(false);
  await tell('You stay. Somebody burns something. Somebody says it’s better like that. The sprinkler goes round.'); await tell('Nobody asks where you’ve been. Priya asks if you want the last sausage. It’s a long time since anybody asked you anything as hard as that.');
  await tell('Derek and Lorraine have the argument about the hedge. They’ve had it before. They both know their lines, and they do them beautifully.'); await hero('It’s a nice street.'); await say('It’s all right, isn’t it?');
  setFlag('bbq'); S.log(G.save, 'Stopped for tea in Larch Close. Nothing happened. I wrote down what everybody had.'); if (flag('note')) end(); G.persist();
}
const end = (): void => { finished(); };

// ---- the house across the road --------------------------------------------------------------------------------------
async function sheet(): Promise<void> {
  await tell('There’s something under a dust sheet. It’s as tall as you are, and it’s round.'); await tell('You lift one corner. It’s the ring. It’s your ring. It’s got everything on it but the last wire, and it’s never been turned on.');
  await tell('There’s a note taped over the button, in your handwriting. DON’T DO THIS ON YOUR OWN.'); if (!flag('sheet')) { setFlag('sheet'); await hero('I never thought of that.'); }
  if (flag('note')) { await tell('Your note’s where you left it, next to theirs.'); return; }
  if (!flag('night')) return;
  await pick([
    { t: 'Leave a note: “It works. Take somebody with you.”', tag: 'talk', run: () => leave(1, 'You tuck it under the tape. You think about Derek, on a glacier, with a ladder.') },
    { t: 'Leave a note: “You’ve got it right. Leave it under the sheet.”', tag: 'heart', run: () => leave(2, 'You tuck it under the tape. You put the sheet back, and you make the corners neat.') },
    { t: 'Leave a note: “Fed the fish.”', tag: 'ask', run: () => leave(3, 'You tuck it under the tape. It seems like enough. It’s what they’d want to know.') },
    { t: 'Not yet', tag: 'bye' },
  ], 'There’s a pencil on a string.');
}
async function leave(n: number, t: string): Promise<void> { setFlag('note', n); G.save.story.streetDay = S.day(G.save); await tell(t); G.sfx('ui'); if (flag('bbq')) end(); }
async function photo(): Promise<void> {
  await tell('It’s you and a dog, on a beach. You’ve got a hat on that you’d never wear.'); await tell('The dog’s Biscuit. She’s gone grey all round the muzzle.');
  if (G.save.story.dead) { await tell('You’ve never seen that. You didn’t know which bits would go first.'); await hero('Good girl. Look at you. You got old.'); } else await tell('She looks as if she’s got a lot to say about the sea.');
}
async function fish(): Promise<void> { if (flag('fed') === S.day(G.save) + 1) { await tell('It’s had its tea. It says it hasn’t.'); return; } setFlag('fed', S.day(G.save) + 1); G.sfx('ui'); await tell(flag('fedN') ? 'It knows the sound of the tin now. It comes up to the top like a small, serious submarine.' : 'There’s a list. “ONE PINCH. He’ll say he hasn’t had any. — You know who.” You give it one pinch. It says it hasn’t had any.'); setFlag('fedN', flag('fedN') + 1); }
async function gnome(): Promise<void> { if (flag('key')) { await tell('He’s fishing in the flower bed. He hasn’t caught anything, and he isn’t worried.'); return; } await tell('You lift the gnome. There’s a key, a woodlouse, and a second, smaller gnome.'); setFlag('key'); G.sfx('quest'); G.toast('You’ve got the key to Number 7', 37); door(); }
/** Locked, until you've looked where everybody looks. */
function door(): void { const b = G.map.buildings[4]; if (b) b.role = flag('key') ? 'number7' : 'locked7'; }
function dress(): void { if (back() === ALL.length) { const q = G.map.buildings[1]!, at = foot(q.doorX - 96, q.doorY + 66); lay('pr_life_19', at, { bw: 30, bh: 14, label: 'Barbecue', light: { r: 70, c: '#ff9a4a', dy: -20, flicker: true } }, () => tell(flag('bbq') ? 'It’s been scrubbed. There’s one sausage left on it, in foil. It says YOU on the foil.' : 'Derek’s stood well back from it. That’s how you know it’s going.')); } }

calls.push((id) => {
  if (id !== 'sec:street') return undefined; const n = past(G.save, 'street', 'note'), T = [
    ['Hello? It’s me. I mean, it’s you. I found your note.', 'I showed Derek. He’s gone to get the ladder.', 'We might not, you know. It’s nice here. But it’s good to know that it’d work.'],
    ['Hello. It’s me. You. I found your note.', 'I’ve put the sheet back. I did wonder, you know. Every so often. Whether I’d missed something.', 'Biscuit says hello. She says it to everybody. But she said it to the phone, and she’s never done that.'],
    ['You fed the fish! Nobody ever thinks of the fish.', 'Maureen says I came back early, and I’ve lost weight, and I gave everybody their things back. I’ve had a cake from Geoff.', 'I don’t know who you are. But thank you. And you’ve left your good pencil.'],
  ];
  return { from: 'Number 7, Larch Close', p: G.save.look, pitch: 1.05, t: T[n - 1] ?? T[2]! };
});
/** They're back on Thursday, and they've got a phone. */
export function postcard(s = G.save): void { const d = s.story.streetDay; if (d !== undefined && !s.story.streetRang && S.day(s) >= Number(d) + 3) { s.story.streetRang = 1; message('sec:street'); } }

export const street: Place = {
  id: 'street', log: 'There’s a street. There are houses on it. It’s got a sprinkler.',
  aside: { runa: 'Where’s the wall? What do they do when something comes?', sable: 'Every one of these doors is unlocked. I’ve got a headache.', thessaly: 'Everybody’s humming, and nobody knows they are.', juno: 'I’ve looked for what’s wrong with it. I’m starting to think that this is just what it’s like.', '*': 'It’s… nice. Is that all right? Can it just be nice?' },
  build: (m): Person[] => {
    still(m); const C = m.centre; mow(m, C.x, C.y, 760, 420); flat(m, C.x, C.y, 700, 330);
    road(m, C.x - 640, C.y + 64, C.x + 640, C.y + 64, 3); road(m, m.spawn.x, C.y + 64, m.spawn.x, m.spawn.y, 1);
    const xs = [-444, -148, 148, 444]; xs.forEach((dx, i) => { const b = house(m, `lm_sub${i}`, C.x + dx, C.y - 86, 'home', 'timber', { w: 156 }); road(m, b.doorX, b.doorY, b.doorX, C.y + 40, 1); });
    // The builder read the plan the wrong way up. He said sorry.
    const b7 = house(m, 'lm_sub4', C.x + 60, C.y + 250, 'locked7', 'garage7', { w: 160 }); road(m, b7.doorX, b7.doorY + 30, b7.doorX + 230, b7.doorY + 30, 1); road(m, b7.doorX + 230, b7.doorY + 30, b7.doorX + 230, C.y + 90, 1);
    for (let x = -600; x <= 600; x += 58) if (Math.abs(x - 60) > 130 && Math.abs(x - 290) > 50 && Math.abs(C.x + x - m.spawn.x) > 60) deco(m, 'pr_meadow_11', C.x + x, C.y + 146, { kind: 'fence', bw: 50, bh: 8 });
    const put2 = (s: string, x: number, y: number, bw = 0, bh = 0, o = {}) => deco(m, s, C.x + x, C.y + y, { bw, bh, ...o });
    for (const dx of [-560, -296, 0, 296, 560]) put2('pr_verdant_2', dx, -92, 40, 16); for (const dx of [-370, 220]) put2('pr_meadow_12', dx, 12, 10, 8, { light: { r: 92, c: '#ffd98a', dy: -44 } });
    put2('pr_life_17', -340, -40, 34, 14); put2('pr_life_17', -44, -40, 34, 14); put2('pr_life_17', 250, -40, 34, 14); put2('pr_life_17', 548, -40, 34, 14); put2('pr_echo_13', -540, -52); put2('pr_echo_13', 60, -50);
    m.rebuildSolid(); const at = (dx: number, dy: number) => m.nearestFree(C.x + dx, C.y + dy, 8), who = (id: string, n: string, sp: string, job: string, tr: Person['traits'], dx: number, dy: number, home: number, title: string) => { X[id] = [dx, dy]; const q = at(dx, dy); return cast(id, n, sp, job, tr, 1, q, home, { story: 'sec.' + id, still: true, title, pitch: id === 'geoff' ? 0.85 : 1 }); };
    return [who('maureen', 'Maureen', 'granny', 'elder', ['warm', 'curious'], -400, 0, 0, 'Number 2'), who('derek', 'Derek', 'farmerm', 'farmer', ['warm', 'proud'], -190, 6, 1, 'Number 4'), who('lorraine', 'Lorraine', 'farmerw', 'farmer', ['proud', 'curious'], -84, -24, 1, 'Number 4'), who('priya', 'Priya', 'scholar', 'scholar', ['curious', 'warm'], 190, 4, 2, 'Number 6'), who('geoff', 'Geoff', 'oldman', 'elder', ['loyal', 'timid'], 488, 0, 3, 'Number 8')];
  },
  lay: () => {
    const C = G.map.centre, b = G.map.buildings; door(); const at = (dx: number, dy: number) => foot(C.x + dx, C.y + dy);
    lay('pr_life_13', at(-232, -6), { bw: 26, bh: 12, label: 'A lawnmower' }, 'It’s been polished. It’s got a name. It’s called Lorraine. There’s been a conversation about that.');
    lay('pr_life_20', at(330, 24), { label: 'A sprinkler' }, 'It goes round. You watch it for longer than you’d meant to.');
    lay('pr_life_18', { x: b[4]!.doorX + 44, y: b[4]!.doorY + 12 }, { bw: 14, bh: 8, label: 'A gnome' }, gnome);
    put('pr_myst_19', at(-560, 40), { bw: 14, bh: 8, label: 'Street sign' }, 'LARCH CLOSE. Somebody’s added, in felt tip, “to what?” Somebody else has added, “everything, really. Ten minutes to the shops.”');
    put('pr_life_17', at(548, -40), { label: 'Bins' }, 'It’s Geoff’s. He’s washed it. There’s a chart on the lid, with colours, and one Wednesday that’s been crossed out so hard it’s gone through.');
    const d = G.person('derek'), l = G.person('lorraine'); if (d && l) chatter(d, ['It’s straight.', 'It’s not straight.', 'It’s straight from the road.', 'Nobody LOOKS at it from the road.', 'Geoff does.', 'Geoff goes across, Derek.'], l, 8); dress();
  },
  room: (rb) => {
    if (rb.role !== 'number7') return; const spots: Record<Lent, [number, number]> = { dish: [92, 188], ladder: [84, 134], level: [204, 102], book: [240, 102] }, art: Record<Lent, string> = { dish: 'keep_9', ladder: 'pr_life_2', level: 'keep_108', book: 'icons_31' };
    for (const k of ALL) if (!flag('got_' + k)) { const [x, y] = spots[k]; const q = lay(art[k], { x, y }, { scale: k === 'ladder' ? 1 : 0.7, label: LENT[k].label }, async () => { await tell(LENT[k].t); setFlag('got_' + k); q.gone = true; G.sfx('pickup'); G.toast(`Picked up ${LENT[k].name}`, 60); }); }
    lay('pr_life_25', { x: 118, y: 172 }, { bw: 50, bh: 14, label: 'Something under a sheet' }, sheet);
    lay('pr_home_2', { x: 188, y: 190 }, { scale: 0.8, bw: 36, bh: 12, label: 'A fish tank' }, fish); put('', { x: 150, y: 116 }, { label: 'A photograph, on the door' }, photo);
  },
  bark: (id) => (flag('met_' + id) ? { maureen: ['Have you eaten?', 'Mind the wet paint. It’s from June.'], derek: ['Drying up nicely.', 'All right?'], lorraine: ['Is it leaning?', 'Don’t look at the left side.'], priya: ['You were whistling.', 'Four minutes. I’ve got ages.'], geoff: ['Nothing to report.', 'Afternoon. Whatever time it is.'] }[id] : { maureen: ['Is that YOU?'], derek: ['Oh! Hello, hello.'], lorraine: ['You’re back!'], priya: ['Hello, stranger.'], geoff: ['Hm.'] }[id]),
  task: () => {
    const t = (goal: string, at?: () => { x: number; y: number } | undefined) => ({ title: 'Larch Close', icon: 37, goal, at }), n7 = () => { const b = G.map.buildings[4]; return b && G.kind === 'world' ? { x: b.doorX, y: b.doorY } : undefined; };
    if (flag('sdone') || !flag('knows')) return undefined; if (!flag('key')) return t('Look under the gnome at Number 7', n7); const k = ALL.find(has); if (k) return t(`Give back ${LENT[k].name}`, () => G.person(LENT[k].who)); if (back() < ALL.length) return t('See what Number 7 has borrowed', n7);
    return flag('bbq') ? t('Look under the sheet at Number 7', n7) : t('Something smells good at Number 4', () => G.person('derek'));
  },

};

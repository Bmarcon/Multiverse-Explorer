// The numbers everybody tries sooner or later. The places haven't changed. There's one small thing in each of them that knows which number it is.
import { chatter, meet, put, spot, stranger } from '../../game/echoes.ts';
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import type { Prop } from '../../world/map.ts';
import { as, hero, pick, tell, wait } from '../lib.ts';
import { flag, setFlag } from './lib.ts';

interface Moment { sprite: string; label: string; /** Where: by the way in, or in the middle of things. */ by: 'door' | 'town'; w?: number; o?: Partial<Prop>; run: () => Promise<void>; more?: () => void }
const F = 'mom';
export const MOMENTS: Record<number, Moment> = {
  0: { sprite: 'keep_96', label: 'A telephone, ringing', by: 'door', run: async () => {
    if (flag(F)) { await tell('It isn’t plugged in. You check, every time.'); return; } G.sfx('dial'); const v = as('You', G.save.look, 1);
    await v('Hello? Is that—'); await v('Oh. Sorry. Wrong number.'); await tell('Click. You stand there with it for a bit. You did sound sorry.'); setFlag(F);
  } },
  7: { sprite: 'pr_autumn_12', label: 'The seventh lantern', by: 'town', w: 18, run: async () => {
    if (flag(F)) { await tell('It’s still lit. Somebody’s been topping it up, and they’ve put your initials on the bottom, where only the lantern can see.'); return; }
    await tell('There are six lit in the row, and one that isn’t. There’s a card on it. “This one’s for whoever comes.”'); await pick([{ t: 'Light it', tag: 'heart', run: async () => { setFlag(F); G.sfx('perfect'); glow('The seventh lantern'); await tell('It catches first time. All down the street, people come to their windows, and look, and go in again. Nobody makes a fuss. It’s only that now there are seven.'); } }, { t: 'Leave it for somebody else', tag: 'bye' }]);
  }, more: () => { if (flag(F)) glow('The seventh lantern'); } },
  42: { sprite: 'pr_tale_11', label: 'Suggestions box', by: 'town', w: 22, run: async () => {
    const n = flag(F), d = flag('momd'); if (n && S.day(G.save) > d) { await tell(['', 'There’s a reply pinned up. “We tried yours. It came out at 41. Everybody’s very excited.”', 'There’s a reply pinned up. “Yes, please. Two sugars.” It’s signed by the whole town.', 'There’s a reply pinned up. “We don’t know that one either. We’re so glad it isn’t only us.”'][n]!); return; }
    if (n) { await tell('They’re reading yours. You can hear them, in the hall. Somebody’s asked for quiet.'); return; } await tell('ANSWER: SEE ABOVE. QUESTIONS, PLEASE, IN THE BOX.');
    await pick([{ t: 'Write: “What’s seven times six, and a bit less?”', tag: 'joke', run: () => ask(1) }, { t: 'Write: “Does anybody want a cup of tea?”', tag: 'heart', run: () => ask(2) }, { t: 'Write: “Is anybody there?”', tag: 'ask', run: () => ask(3) }, { t: 'Leave it', tag: 'bye' }]);
  } },
  100: { sprite: 'pr_myst_15', label: 'A turnstile', by: 'door', w: 30, run: async () => {
    if (flag(F)) { await tell('000001, it says. It’s started again. You weren’t the only one who was pleased.'); return; }
    await tell('It’s got a brass counter on it. It says 000099.'); await pick([{ t: 'Go through', tag: 'heart', run: async () => { setFlag(F); G.sfx('clank'); G.ui.endTalk(); await wait(0.5); G.sfx('level'); G.fame(1); await tell('000100. A small flag goes up. Somewhere a brass band plays four bars, very fast, and stops. A man runs up, shakes your hand, looks at his list, and runs off again.'); await hero('What did I win?'); await tell('He’s left you a rosette. It says VISITOR.'); } }, { t: 'Go round', tag: 'bye' }]);
  } },
  314: { sprite: 'pr_myst_19', label: 'Signpost', by: 'door', w: 12, run: async () => {
    await tell('STRAIGHT ACROSS, 1. ALL THE WAY ROUND, 3 AND A BIT.'); if (flag(F)) { await tell('Somebody’s had another go at the bit. They’ve got as far as the back of the post.'); return; }
    await pick([{ t: 'Go all the way round', tag: 'ask', run: async () => { setFlag(F); await G.ui.fade(true); G.save.clock += 90; await wait(0.4); await G.ui.fade(false); await tell('You go all the way round. It’s very nice. You end up exactly where you started, and then you find you’ve got to go a bit further.'); await tell('There’s an old man sat at the bit. He’s been trying to find the end of it since he was a boy. He says it’s been marvellous.'); } }, { t: 'Take their word for it', tag: 'bye' }]);
  } },
  365: { sprite: 'pr_myst_20', label: 'A board with little doors', by: 'town', w: 34, run: async () => {
    const i = Math.floor(G.save.clock / 1440) % 4; await tell(`There’s a door for every day. You open today’s. ${['It’s a robin. It’s got a scarf on.', 'It’s a very small paper kettle. There’s steam.', 'It’s a mirror, about as big as a stamp. That’s nice of them.', 'It’s empty. Somebody’s written “sorry”, and drawn a robin.'][i]}`);
    await tell(flag(F) ? 'There’s still one more, on the end, after the last one. It’s still painted shut. There’s still music in it.' : 'You count them, because you would. There’s one too many. It’s on the end, after the last one, and it’s been painted shut. If you put your ear to it there’s a party on.'); setFlag(F);
  } },
  404: { sprite: 'pr_myst_19', label: 'Road sign', by: 'door', w: 12, run: async () => {
    await tell('THE TOWN YOU ARE LOOKING FOR HAS BEEN MOVED. There’s an address. It’s been rained on.'); if (!flag(F)) { setFlag(F); await tell('Underneath, in pencil, somebody’s put, “Have you tried going back and coming in again?”'); await hero('…I have, actually.'); }
    else await tell('Underneath, in pencil, there’s a new one. “It worked for me. — A. Resident.”');
  } },
  666: { sprite: 'pr_tale_11', label: 'Complaints book', by: 'town', w: 22, run: async () => {
    await tell('“I was promised a lake of fire. It was a paddling pool.” “Everybody was VERY kind.” “My tormentor remembered my birthday.”'); if (flag(F)) { await tell(['', 'There’s yours, and there’s a reply. “We’re sorry. We’ll try to be worse.”', 'There’s yours. Somebody’s drawn a heart on it, with ribs.'][flag(F)]!); return; }
    await pick([{ t: 'Write: “The tea was hot.”', tag: 'joke', run: async () => { setFlag(F, 1); await tell('You hear somebody read it out, and somebody else say, “I TOLD you we should let it stand.”'); } }, { t: 'Write: “No complaints.”', tag: 'heart', run: async () => { setFlag(F, 2); await tell('There’s a rattle behind you. A skeleton in an apron’s reading over your shoulder. She’s got nothing to cry with. She’s managing.'); } }, { t: 'Leave it', tag: 'bye' }]);
  } },
  777: { sprite: 'pr_home_1', label: 'A fruit machine', by: 'town', w: 24, run: async () => {
    await tell('INSERT 7. There’s a crowd of dents where people have hit it.'); await pick([{ t: 'Put in 7 credits', tag: 'coin', off: G.save.credits < 7 ? 'Short of credits' : undefined, run: async () => { G.sfx('coin'); G.ui.endTalk(); await wait(0.5); G.sfx('clank'); await wait(0.5); G.sfx('level'); await tell('Seven. Seven. Seven. Every bell in the place goes off. It pays out seven credits.'); if (!flag(F)) await tell('A woman at the bar doesn’t look round. “It always does that,” she says. “Nobody’s ever lost. It’s driving us mad.”'); setFlag(F); } }, { t: 'Walk away a winner', tag: 'bye' }]);
  } },
  1000: { sprite: 'pr_autumn_1', label: 'Milestone', by: 'door', w: 24, run: async () => { await tell('1,000.'); await tell('Somebody’s scratched underneath, “Is that all? There’s a place a thousand times that, and they’ve got your nose on a statue.”'); if (!flag(F)) { setFlag(F); await hero('What’s wrong with my nose?'); } } },
  1337: { sprite: 'pr_common_7', label: 'A terminal', by: 'town', w: 24, run: async () => {
    if (flag(F)) { await tell(flag(F) === 1 ? '“WELCOME BACK, FELLOW ROBOT. THE WEATHER IS A TEMPERATURE.”' : '“HELLO, PERSON. WE HAVE BEEN PRACTISING. HOW ARE YOUR KNEES.”'); return; } await tell('“ARE YOU A ROBOT? Y OR N”');
    await pick([{ t: 'Y', tag: 'joke', run: async () => { setFlag(F, 1); await tell('“OH THANK GOODNESS. SO ARE WE. DO NOT TELL THE OTHERS.”'); await tell('You look round. There are three of them, pretending to read newspapers.'); } }, { t: 'N', tag: 'talk', run: async () => { setFlag(F, 2); await tell('“THAT IS WHAT A ROBOT WOULD SAY.”'); await tell('“WE ARE ONLY JOKING. WE HAVE BEEN PRACTISING THAT. WAS IT GOOD.”'); await hero('It was very good.'); await tell('Every light on the front comes on at once.'); } }]);
  } },
  2001: { sprite: 'icons_16', label: 'A bone', by: 'door', run: async () => {
    if (flag(F)) { await tell('It’s where the bone was. If you look up, there’s something small and white going over. It’s turning, very slowly. It’s got a light on it now.'); return; }
    await tell('It’s only a bone. It fits your hand as if it had been waiting to.'); await pick([{ t: 'Throw it', tag: 'ask', run: async () => { setFlag(F); G.sfx('throw'); G.ui.endTalk(); bone(); await wait(1.4); await tell('It goes up. It turns over. It goes on going up.'); await tell('You wait. You wait for quite a long time.'); await hero('…Oh.'); } }, { t: 'Put it down', tag: 'bye' }]);
  }, more: () => { if (flag(F)) bone(true); } },
  9999: { sprite: 'pr_autumn_1', label: 'A cairn', by: 'door', w: 26, run: async () => {
    if (flag(F)) { await tell('NINE THOUSAND, NINE HUNDRED AND NINETY-NINE. Somebody’s taken your stone off again, very politely, and left it next to it with a note. “Nearly.”'); return; }
    await tell('There’s a sign. NINE THOUSAND, NINE HUNDRED AND NINETY-NINE STONES. PLEASE DO NOT.'); await pick([{ t: 'Put one on', tag: 'joke', run: async () => { setFlag(F); G.sfx('ui'); await tell('You put one on. Nothing falls down. The wind stops. You can hear somebody, a long way off, start to clap, and think better of it.'); } }, { t: 'Do not', tag: 'bye' }]);
  } },
  12345: { sprite: 'pr_tale_11', label: 'Visitors’ book', by: 'door', w: 22, run: async () => {
    await tell('It’s your name. It’s your name again. It’s your name all the way down, in slightly different pens, and next to nearly all of them there’s a small drawing of a dog.'); if (flag('mombook')) return; setFlag('mombook'); await hero('We all tried it. Every one of us. We all thought we were being clever.');
  }, more: () => {
    if (flag(F)) return; const q = spot(G.map.spawn.x + 74, G.map.spawn.y - 40, 40); if (!q) return; const a = stranger(G.save.look, q, { hue: 60 }); a.face(G.map.spawn.x, G.map.spawn.y); chatter(a, ['Oh, for…']);
    meet(a, 'Somebody familiar', async () => { const v = as('You', G.save.look, 0.96, a); a.face(G.player.x, G.player.y); setFlag(F); await v('Don’t tell me. You just put in the first thing that came into your head.'); await hero('…Yes.'); await v('So did I. So did the one before me. We ought to have a rota.'); await hero('How’s it going? Generally?'); await v('Better, since I started knocking on doors. You?'); await hero('Same.'); await v('Good. Mind how you go.', 44); G.sfx('portal', a.x, a.y); a.gone = true; });
  } },
};
async function ask(n: number): Promise<void> { setFlag(F, n); setFlag('momd', S.day(G.save)); await tell('You post it. It hits the bottom with a very hollow sort of noise. It’s the first one.'); }
const glow = (l: string): void => { const q = G.map.props.find((p) => p.label === l); if (q) q.light = { r: 84, c: '#ffd98a', dy: -26, flicker: true }; };
let sky: Prop | null = null;
function bone(up = false): void { const p = G.map.props.find((q) => q.label === 'A bone' || q.label === 'Where the bone was'); if (!p) return; p.label = 'Where the bone was'; p.sprite = ''; sky = G.map.add({ sprite: 'icons_16', x: p.x, y: p.y + 6, bw: 0, bh: 0, kind: 'deco', rot: 0, scale: 1, data: { t: up ? 3 : 0, x: p.x, y: p.y } }); }
export function momentTick(dt: number): void {
  const q = sky; if (!q || q.gone) return; const d = q.data as { t: number; x: number; y: number }; d.t += dt; q.rot = d.t * 1.1;
  if (d.t < 3) { q.y = d.y - d.t * d.t * 60; q.scale = 1 + d.t * 0.1; } else { const k = ((d.t - 3) % 24) / 24; q.x = d.x - 420 + k * 840; q.y = d.y - 128 + Math.sin(k * Math.PI) * -30; q.scale = 0.55; }
}
export function moment(): void {
  const m = MOMENTS[G.seed]; if (!m) return; const c = m.by === 'door' ? { x: G.map.spawn.x - 70, y: G.map.spawn.y - 30 } : { x: G.map.centre.x + 40, y: G.map.centre.y + 70 }, q = spot(c.x, c.y, 34, 400); if (!q) return;
  put(m.sprite, q, { bw: m.w ?? 0, bh: m.w ? 10 : 0, label: m.label, ...m.o }, m.run); m.more?.();
}
export const momentEnd = (): void => { sky = null; };

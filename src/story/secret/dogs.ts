// Twelve dogs, one house with stairs, and nobody to use them. They've kept it aired.
import { meet, put, roam } from '../../game/echoes.ts';
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import type { Actor } from '../../game/actor.ts';
import type { Topic } from '../../game/talk.ts';
import { by, hero, log, pick, scene, tell, walkTo } from '../lib.ts';
import { clear, foot, lay } from '../mysteries/lib.ts';
import { deco, finished, flag, hound, house, mow, past, road, setFlag, still, type P2, type Place } from './lib.ts';

const PACK: { id: string; sprite: string; name: string; hue?: number; t: string[] }[] = [
  { id: 'flo', sprite: 'collie', name: 'Flo', t: ['Flo looks at you, and then at everybody else, and then at the gate. She’s counting.', 'She lets you do the one ear. The other one’s for listening.'] },
  { id: 'colonel', sprite: 'dachs', name: 'The Colonel', t: ['The Colonel inspects your boots. They’ve passed.', 'He walks you to the end of the path and back. It’s four feet long. So’s the Colonel.'] },
  { id: 'duchess', sprite: 'shaggy', name: 'Duchess', t: ['The Duchess allows it. She looks the other way, so that nobody’ll think she asked.', 'You stop. She puts her head back under your hand, by accident.'] },
  { id: 'bean', sprite: 'pug', name: 'Bean', t: ['Bean’s very small, and breathes like a kettle. He leans on your foot.', 'You move your foot. Bean moves.'] },
  { id: 'dave', sprite: 'collie', name: 'Dave', hue: 25, t: ['Dave’s rolled in something. He’d like you to know what.', 'He’s been in again. It’s a different one.'] },
  { id: 'gravy', sprite: 'dachs', name: 'Gravy', hue: 30, t: ['Gravy’s asleep. One of his legs is still on the walk.', 'You say “dinner”, very quietly. The leg stops.'] },
  { id: 'tibbs', sprite: 'shaggy', name: 'Mrs Tibbs', hue: 20, t: ['Mrs Tibbs has been told that she’s a cat. She’s appealing.', 'She brings you a mouse. It’s a leaf. You thank her for the mouse.'] },
  { id: 'kevin', sprite: 'pug', name: 'Colin', hue: 340, t: ['Colin’s brought you a stick. It’s a bit of fence.', 'He’s brought you the rest of the fence.'] },
  { id: 'two', sprite: 'collie', name: 'Number Two', hue: 200, t: ['You ask him where Number One is. He looks at Flo.', 'He practises looking at the gate the way she does. He’s getting better.'] },
  { id: 'trousers', sprite: 'dachs', name: 'Trousers', hue: 345, t: ['He won’t say whose they were.', 'He’s let you hold one end. You’re pulling. He’s having a wonderful time.'] },
  { id: 'fog', sprite: 'shaggy', name: 'Fog', hue: 190, t: ['There’s a dog in there somewhere. You find a nose.', 'You find the nose again. It was at the other end.'] },
  { id: 'queue', sprite: 'pug', name: 'Queue', hue: 15, t: ['He’s behind you. He’s been behind you since the gate.', 'You turn round. So does he. He’s still behind you.'] },
];
const WALK: { n: string; t: string; sprite: string }[] = [
  { n: 'One lamp post', sprite: 'pr_meadow_12', t: 'One lamp post. Flo reads it from the bottom up. Somebody’s left a reply.' },
  { n: 'Two bales', sprite: 'pr_meadow_13', t: 'Two bales. You’re meant to jump them. You go round. Flo pretends she hasn’t seen.' },
  { n: 'Three sheep', sprite: 'sheep', t: 'Three sheep, in a straight line. They don’t look as if the line was their idea.' },
  { n: 'Four trees', sprite: 'tr_meadow_0', t: 'Four trees. This takes a while.' },
  { n: 'Three holes', sprite: 'pr_extra_12', t: 'Three holes. Two are only holes. She looks at the third one, and then at you, and you say you won’t tell anybody.' },
  { n: 'Two benches', sprite: 'pr_meadow_14', t: 'Two benches, for people. Nobody’s ever sat on them. They’ve been kept clean, the only way a dog knows how.' },
  { n: 'One gate', sprite: 'pr_myst_15', t: 'One gate. She puts her nose through it and breathes in, all the way. She does it every day. Then she takes you home.' },
];
let moss: Actor | null = null, stops: P2[] = [], going = false, first = false;
const last = (): number => WALK.length + 1;
const doorstep = (): P2 => { const b = G.map.buildings[0]!; return { x: b.doorX + 34, y: b.doorY + 26 }; };
const bark = (a: Actor) => { a.emote(44, 1.4); G.sfx('bark', a.x, a.y, 0.8 + (a.hue % 7) * 0.06 + (a.sprite === 'dachs' ? 0.3 : a.sprite === 'pug' ? 0.2 : 0)); };

async function pat(a: Actor, k: number): Promise<void> { const d = PACK[k]!, n = Number(G.d!.flags['pat' + k] ?? 0); bark(a); await tell(d.t[Math.min(n, d.t.length - 1)]!); if (n < 2) setFlag('pat' + k, n + 1); }
async function onFlo(a: Actor): Promise<void> {
  const w = flag('walk'); if (w > last() || !flag('met')) { await pat(a, 0); return; }
  if (w) { bark(a); await tell('She looks at you, and then she looks at where you’re going. It’s a very clear look.'); return; }
  bark(a); await tell('She’s brought you her lead. She’s holding the end with the clip on it. The end she’s offering you is the loop.');
  await pick([{ t: 'Take the lead', tag: 'heart', run: async () => { setFlag('walk', 1); G.sfx('quest'); await tell('There’s writing on the inside, in biro. “One, two, three, four, three, two, one, and home.”'); await hero('Who’s walking who?'); await tell('She’s already gone.'); } }, { t: '“In a minute.”', tag: 'bye' }]);
}
/** The first time anybody has come up that road in all the time there's been a road. */
async function hello(l: Actor[]): Promise<void> {
  first = false; setFlag('met');
  await scene(async () => {
    for (const a of l) a.face(G.player.x, G.player.y); await tell('There are twelve dogs sitting in a row across the road. They’re all looking at you. None of them’s breathing.');
    G.ui.endTalk(); for (const a of l) bark(a); G.shake(4);
  });
  l.forEach((a, i) => { if (i) roam(a, i % 2 ? G.player : { x: a.homeX, y: a.homeY }, 60 + i * 9, 96 + i * 4); });
  G.toast('You’ve been licked by most of them', 63);
}
async function step(): Promise<void> {
  if (going) return; going = true; const w = flag('walk'), a = moss!;
  try {
    if (w <= WALK.length) { await scene(async () => { a.face(stops[w - 1]!.x, stops[w - 1]!.y); await tell(WALK[w - 1]!.t); }); setFlag('walk', w + 1); }
    else { await scene(async () => { bark(a); await tell('It’s a house. It’s got stairs in it, and door handles, and all the things a dog’s got no use for.'); await tell('She’s sat down on the step. She isn’t coming in. It isn’t hers.'); }); setFlag('walk', w + 1); G.toast('The door’s been left open', 37); }
  } finally { going = false; }
}

// ---- the house -----------------------------------------------------------------------------------------------------
async function leads(): Promise<void> {
  const s = G.save; await tell('Thirteen hooks, and thirteen leads. Every tag’s in different handwriting.'); await tell('MOSS, if found please ring. DAVE. He’s friendly. BEAN, and a heart. There’s a number after each of them. You know that sort of number. You dial them.');
  await hero('They’re from all over. They’ve all got somebody.');
  if (s.story.dead) { await tell('One of the hooks has a lead on it, and no dog. BISCUIT, says the tag. It’s your handwriting.'); await tell('You go back out on the step and look at every one of them again, to be sure. None of them’s her. Flo lets you look.'); } else await tell('One of the hooks has a lead on it, and no dog. The tag’s blank.');
  setFlag('read');
}
async function bed(): Promise<void> {
  await tell('The bed’s been made by somebody with no thumbs. It’s been turned round in three times, and then left alone, so that it’d be nice for whoever came.');
  if (!flag('read')) return; await hero('You wait here. Don’t you? All of you. You’ve kept it ready in case it’s one of yours.');
}
async function lodger(): Promise<void> {
  const say = flag('bean'); if (say) { await tell('There’s a clean patch on the rug, about the size of a pug.'); return; }
  await tell('Something’s breathing like a kettle. It’s Bean. He’s followed you in, and he isn’t supposed to, and he’s brought his lead.'); await tell('He puts it on your boot. He looks at the door, and then he looks at you, and he does it again, in case you’re slow.');
  await pick([
    { t: '“I might know somebody.”', tag: 'heart', run: async () => { setFlag('bean'); await tell('Bean sits down on your foot. It’s settled, as far as Bean’s concerned.'); await tell('You’ll have to think who. There must be somebody at the Citadel who could do with being leaned on.'); done(); } },
    { t: '“Yours’ll come, Bean. You wait there.”', tag: 'talk', run: async () => { await tell('He thinks it over. He takes his lead back, and he goes and sits by the gate, right at the front.'); setFlag('kept'); done(); } },
  ]);
}
const done = (): void => { if (!flag('sdone')) log('A town with nobody in it but dogs. They’ve made up a bed, in case somebody comes for one of them.'); finished(); };

// ---- somebody at the Citadel --------------------------------------------------------------------------------------------
const HOME: Record<string, { yes: string[]; day: string[]; dx: number }> = {
  ott: { dx: 30, yes: ['No.', 'What’s it called?', 'That isn’t a name. That’s a vegetable.', '…Does he like fish?'], day: ['He’s looked at every poster on that board. He’s not said a word. He’d make a good sergeant.', 'He sat on a bounty this morning. I’ve let the fellow off.'] },
  ladle: { dx: 34, yes: ['Does he eat soup?', 'Everybody who eats soup’s welcome. That’s the whole of the rules.', 'Oh, he’s LEANING on me.'], day: ['He has his with a bit of bread in. He’s got a spoon. He doesn’t use it. He just likes to have one.', 'I drop things on purpose now. I’ve gone soft.'] },
  nine: { dx: 28, yes: ['State the purpose of the animal.', 'There is a form for that. Nobody has ever filled it in.', 'I have filled it in.'], day: ['The animal has been stamped. It asked to be.', 'It has slept on every record from L to P. I have found that I do not mind.'] },
};
const NAMES: Record<string, string> = { ott: 'Ott', ladle: 'Ladle', nine: 'Nine' };
export const beanWith = (s = G.save): string => String(s.story.bean ?? '');
/** Somebody to lean on. Whoever you ask first says yes, one way or another. */
export function beanTopics(a: Actor): Topic[] {
  const id = a.person?.id ?? '', h = HOME[id]; if (!h || G.kind !== 'citadel' || G.map.hall || !past(G.save, 'dogs', 'bean')) return []; const say = by(a), w = beanWith();
  if (w === id) return [{ t: 'How’s Bean?', tag: 'heart', run: () => say(h.day[S.day(G.save) % h.day.length]!) }]; if (w) return [];
  return [{ t: 'Do you want a dog?', tag: 'heart', run: async () => { const [q, ...l] = h.yes; await say(q!); if (id === 'nine') await hero('Company.'); else await hero(id === 'ott' ? 'Bean.' : 'He eats everything.'); for (const t of l) await say(t); G.save.story.bean = id; G.ui.endTalk(); await G.ui.fade(true); place(); G.sfx('bark', undefined, undefined, 1.2); await G.ui.fade(false); log(`Bean lives with ${NAMES[id]} now. I went and fetched him. He’d packed. It was his lead.`); G.persist(); } }];
}
let placed: unknown = null;
export function place(): void {
  const id = beanWith(), h = HOME[id]; if (!h || G.kind !== 'citadel' || G.map.hall) return; const a = G.person(id), at = a ?? { x: G.map.centre.x, y: G.map.centre.y + 90 }; placed = G.map;
  const q = G.map.nearestFree(at.x + (a ? h.dx : 0), at.y + 10, 7), d = hound('pug', q); d.face(at.x, at.y);
  G.map.add({ sprite: '', x: q.x, y: q.y, bw: 0, bh: 0, kind: 'use', tag: 'sec:bean', label: 'Bean' });
}
/** The square is built again every time you walk in, so he has to be put back. */
export function beanTick(): void { if (G.kind === 'citadel' && placed !== G.map) { placed = G.map; if (beanWith()) place(); } }
export async function patBean(): Promise<void> { const d = G.actors.find((q) => q.sprite === 'pug'); if (d) bark(d); await tell(['He leans on you. Then he goes back and leans on somebody else. There’s plenty of him to go round.', 'He’s breathing like a kettle that’s nearly there.', 'He shows you his lead. He doesn’t want to go anywhere. He just wants you to know he’s got it.'][S.day(G.save) % 3]!); }

export const dogs: Place = {
  id: 'dogs', log: 'Barking. That’s what it says on the scanner, and it’s also what they’re doing.',
  aside: { runa: 'I had one like that. She was a better hunter than me. Don’t tell anybody.', sable: 'If anybody asks, I didn’t get down on the floor.', thessaly: 'They’re all talking at once, and it’s all the same word. It’s “you”.', juno: 'Twelve. I’ve counted them twice, and I’d like to count them again.', '*': 'Can we stay? I’m only asking. Can we, though?' },
  build: (m) => {
    still(m); const C = m.centre; mow(m, C.x, C.y, 330, 260); mow(m, m.spawn.x, m.spawn.y - 40, 330, 240);
    const b = house(m, 'bd_meadow_0', C.x, C.y - 120, 'dogs', 'timber'); road(m, b.doorX, b.doorY, C.x, C.y + 40, 1);
    for (let i = 0; i < 10; i++) { const a = 0.15 + (i / 10) * Math.PI * 2, x = C.x + Math.cos(a) * 250, y = C.y + 60 + Math.sin(a) * 150; if (Math.abs(x - C.x) < 120 && y < C.y) continue; m.add({ sprite: 'pr_life_14', x, y, bw: 40, bh: 18, kind: 'deco' }); if (i % 3 === 0) deco(m, 'pr_common_10', x + 34, y + 12); }
    m.rebuildSolid(); return [];
  },
  lay: () => {
    const m = G.map, C = m.centre, S0 = m.spawn; going = false; stops = WALK.map((_, i) => { const a = 2.2 + (i / WALK.length) * Math.PI * 1.75; return foot(C.x + Math.cos(a) * 430, C.y + 40 + Math.sin(a) * 330); });
    WALK.forEach((w, i) => { const at = stops[i]!, n = [1, 2, 3, 4, 3, 2, 1][i]!; for (let k = 0; k < n; k++) { const q = clear(at.x + (k - (n - 1) / 2) * 44, at.y - 34, 20, 90); if (w.sprite === 'sheep') { const a = hound('sheep', { x: at.x + (k - 1) * 36, y: at.y - 30 }); a.face(at.x, at.y + 99); } else put(w.sprite, q, i < 2 || i > 4 ? { bw: 24, bh: 10 } : {}); } });
    m.rebuildSolid();
    const met = flag('met') > 0, U = { x: C.x - S0.x, y: C.y - S0.y }, k = 170 / (Math.hypot(U.x, U.y) || 1), row = { x: S0.x + U.x * k, y: S0.y + U.y * k }, bean = flag('bean') > 0 && !!beanWith();
    const l = PACK.flatMap((d, i) => { if (d.id === 'bean' && bean) return []; const at = met ? foot(C.x + Math.cos(i * 1.7) * (90 + (i % 4) * 34), C.y + 70 + Math.sin(i * 1.7) * 80) : foot(row.x + (i - 5.5) * 26, row.y + (i % 2) * 12), a = hound(d.sprite, at, { hue: d.hue ?? 0 }); a.homeX = at.x; a.homeY = at.y; if (d.id === 'flo') { moss = a; meet(a, d.name, () => onFlo(a)); } else { meet(a, d.name, () => pat(a, i)); if (met && d.id !== 'gravy') roam(a, at, 40 + (i % 3) * 20, 40 + (i % 5) * 14); } a.face(S0.x, S0.y); return [a]; });
    first = !met; row0 = l; const w = flag('walk'); if (moss && w > 0) { const at = w > last() ? doorstep() : w === last() ? doorstep() : stops[w - 1]!; moss.x = at.x; moss.y = at.y + 14; }
    if (flag('sdone')) lay('pr_common_10', foot(C.x + 40, C.y - 70), { label: 'A bowl with your name on it' }, 'It’s spelled right. You don’t know how. There’s half a biscuit in it, and it’s been left for you, and it took somebody a great deal of willpower.');
  },
  tick: () => {
    if (G.kind !== 'world' || G.busy) return; const p = G.player; if (first) { const c = row0[5]; if (c && Math.hypot(p.x - c.x, p.y - c.y) < 130) void hello(row0); return; }
    const w = flag('walk'), a = moss; if (!a || !w || w > last() || going) return; const at = w <= WALK.length ? stops[w - 1]! : doorstep();
    if (Math.hypot(a.x - at.x, a.y - at.y) > 26 && !a.script) void walkTo(a, at.x, at.y + 12, 118);
    if (Math.hypot(p.x - at.x, p.y - at.y) < 62) { if (Math.hypot(a.x - at.x, a.y - at.y) > 40) { const q = G.map.nearestFree(at.x + 16, at.y + 10, 7); a.x = q.x; a.y = q.y; } a.script = undefined; void step(); }
  },
  room: (b) => {
    if (b.role !== 'dogs') return;
    lay('pr_tale_8', { x: 236, y: 112 }, { label: 'Thirteen hooks' }, leads); lay('', { x: 112, y: 158 }, { label: 'A bed, made up' }, bed); if (!flag('kept')) lay(flag('bean') ? '' : 'ch_pug_s', { x: 176, y: 158 }, { scale: 0.72, label: flag('bean') ? 'A clean patch' : 'Bean' }, lodger);
  },
  task: () => { const w = flag('walk'); return !flag('met') || w > last() && flag('sdone') ? undefined : { title: 'Barking', icon: 63, goal: !w ? 'See what Flo wants' : w <= last() ? 'Follow Flo' : 'Look round the house', at: () => (w > last() ? { x: G.map.buildings[0]?.doorX ?? 0, y: G.map.buildings[0]?.doorY ?? 0 } : w && w <= WALK.length ? stops[w - 1] : w ? doorstep() : moss ?? undefined) }; },
  end: () => { moss = null; stops = []; going = false; first = false; row0 = []; placed = null; },
};
let row0: Actor[] = [];
